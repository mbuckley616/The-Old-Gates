/* global THREE */
/* The Gilded Coast's house kit, the house itself (Session 3703). `world/coast-kit.js` is the contract and the only file a
   piece calls; this one and those beside it are what it is made with.
   One house is worked out once, by `plan(spec, place)`, into a sheet of plain numbers (`h`). Three things are made from that
   sheet and so agree: `near(P, h)` (the house to walk past), `far(P, h)` (walls, roof, what stands on the roof) and
   `solids(h)` (what stops a body, and what holds one up).
   A house's own frame: x along its front, z out of its door, y up from its ground floor. Its front looks along
   (sin yaw, cos yaw). A FACE is drawn in a frame of its own (`Pen.frame`): x along it, z out of it; so the street side, a
   side that turns a corner and the back are drawn by the same lines (`wall`) */
import { M, SHADE, sleeps } from './coast-kit-mat.js';
import { stream } from './ironhaven-kit-house.js';
import * as B from './coast-kit-bits.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
const _c = new THREE.Color(), LIN = new Map();
export const lin = (hex) => { let v = LIN.get(hex); if (!v) { _c.set(hex); LIN.set(hex, (v = [_c.r, _c.g, _c.b])); } return v; };
const F_ = 1, K_ = 2, L_ = 4, R_ = 8, T_ = 16, U_ = 32, SIDES = 15;

/* ---------------- the registers ----------------
   Colours are sRGB. `paint` is what shutters, doors and iron-work are painted: few, and faded by salt and sun; each keeps its
   place in `SHADE` (coast-kit-mat.js), which is the same colour from afar */
const PAINT = [0, 0x93a5a7, 0x93a08b, 0xa2806a, 0x9aa5a8, 0xb5a27c, 0x82969c, 0xa68e80], TILE = [0xb5603c, 0xa95738, 0xbe6e48, 0xa04f33, 0xb9694a], TRIM = 0xf1e8d5, IRON = 0x25282b;
export const LOOKS = {
  /* the Avenue: great fronts of dressed stone. A tall ground floor cut in deep courses, the first floor taller still with
     its balconies, one or two plain ones, an attic of small windows over the cornice */
  avenue: { wall: [0xe9dcc0, 0xeee3cc, 0xe3d4b4, 0xebdfc6, 0xe6d6ba], ground: [0xd9c8a6, 0xdfd0b1, 0xd2c09c], base: 0xb5a586, paint: [1, 2, 4, 6], surf: M.ashlar, gsurf: M.rustic, bay: 2.7,
    st0: [4.3, 4.6], up: [3.2, 3.5], noble: 0.65, attic: 2.45, pitch: [23, 28], eave: 0.62, shut: 0.7, roofs: { side: 0.45, hip: 0.1, front: 0, flat: 0.45 } },
  /* the mages' hill: villas in their own gardens, lime-washed in warm pale colours, low hipped roofs, a loggia, a lantern room */
  hill: { wall: [0xf0e3c8, 0xeacfb0, 0xecdabd, 0xe6c9a8, 0xf2e8d6, 0xe3d6b8], ground: null, base: 0xc0ae8c, paint: [1, 2, 4, 5, 6], surf: M.plaster, gsurf: M.plaster, bay: 2.9,
    st0: [3.5, 3.8], up: [3.1, 3.4], noble: 0.2, attic: 0, pitch: [20, 25], eave: 0.7, shut: 0.85, roofs: { side: 0.2, hip: 0.55, front: 0, flat: 0.25 } },
  /* the old town: narrow, stacked, worn; each floor a little further out than the one below; stairs outside, washing, vines */
  old: { wall: [0xe5cda4, 0xdfb99a, 0xecdfc2, 0xdcc49e, 0xe4c4a9, 0xd8ccae, 0xe9d4b2, 0xd6b08f], ground: null, base: 0xa08e70, paint: [1, 2, 3, 4, 5, 6, 7], surf: M.worn, gsurf: M.worn, bay: 2.0,
    st0: [2.75, 3.1], up: [2.6, 2.85], noble: 0, attic: 0, pitch: [21, 31], eave: 0.42, shut: 0.9, roofs: { side: 0.5, hip: 0.05, front: 0.2, flat: 0.25 } },
  /* the basins: warehouses with their ends to the water, a door over a door and a beam to haul by */
  store: { wall: [0xd9c7a2, 0xcdb58c, 0xdfd1b2, 0xc9a883], ground: [0xc2b08d, 0xb7a584], base: 0x958467, paint: [3, 5, 6, 7], surf: M.ashlar, gsurf: M.rustic, bay: 2.6,
    st0: [3.7, 4.1], up: [2.9, 3.2], noble: 0, attic: 0, pitch: [24, 31], eave: 0.4, shut: 0.5, roofs: { side: 0.12, hip: 0, front: 0.88, flat: 0 } },
  /* and the sailors' houses beside them, and all of Portclare's: small, painted, each its own colour */
  sailor: { wall: [0xbdc6c0, 0xe5cfaa, 0xddb59c, 0xece3d0, 0xced3bb, 0xdcc9b0, 0xc9cec8, 0xe4c1a0], ground: null, base: 0x9c8d72, paint: [1, 3, 4, 5, 6, 7], surf: M.plaster, gsurf: M.plaster, bay: 2.1,
    st0: [2.8, 3.1], up: [2.6, 2.8], noble: 0, attic: 0, pitch: [27, 36], eave: 0.38, shut: 0.9, roofs: { side: 0.6, hip: 0.08, front: 0.24, flat: 0.08 } },
};
LOOKS.farm = { ...LOOKS.old, wall: [0xe9dab8, 0xe2c596, 0xdfcfac], roofs: { side: 0.9, hip: 0.1, front: 0, flat: 0 }, bay: 2.8, jut: 0 };
export const ROOFS = ['side', 'hip', 'front', 'flat'];

/* ---------------- one house, worked out ---------------- */
export function plan(spec, place) {
  const look = LOOKS[spec.look] ? spec.look : 'avenue', L = LOOKS[look], r = stream(spec.seed >>> 0), w = spec.w, d = spec.d, n = clamp(spec.storeys || 3, 1, 5), a = w / 2;
  const h = { spec, look, L, seed: spec.seed >>> 0, x: place.x, z: place.z, yaw: place.yaw, cs: Math.cos(place.yaw), sn: Math.sin(place.yaw), F: place.floor, lo: Math.min(place.low ?? place.floor, place.floor) - place.floor - 0.6, w, d, n, dress: { L: false, R: false, B: false, ...(spec.dress || {}) } };
  const great = look === 'avenue', old = look === 'old', store = look === 'store', villa = look === 'hill', party = spec.party || {}; h.great = great; h.store = store;
  const against = (o) => (!o ? null : o === true ? { h: null, off: 0 } : o.h ? o : { h: o, off: 0 }); h.pl = against(party.left); h.pr = against(party.right);                          /* a neighbour's own sheet, with what `put` it there (`off`: how far its front stands behind this one's) */
  { const g = (lx) => (place.ground ? place.ground(h.x + lx * h.cs + (d / 2 + 0.7) * h.sn, h.z - lx * h.sn + (d / 2 + 0.7) * h.cs) : place.floor) - h.F; h.steep = Math.min(g(-a), g(a)) < -1; }   /* a street that climbs along the front: no shop window over a tall foot, no stair to hang in the air */
  /* the storeys */
  h.shop = !!spec.shop && !store && !h.steep; h.A = spec.arcade ? (spec.arcade === true ? 2.7 : spec.arcade) : 0;
  const up = lerp(L.up[0], L.up[1], r()), st = [lerp(L.st0[0], L.st0[1], r()) + (h.A && !great ? 0.5 : 0)]; for (let k = 1; k < n; k++) st.push(great && k === n - 1 && n >= 4 ? L.attic : k === 1 ? up + L.noble : up);
  if (h.A) st[0] = spec.arcadeTall || (great ? 4.45 : 3.7);                      /* an arcade runs level from house to house */
  const sy = [0]; for (const s of st) sy.push(sy[sy.length - 1] + s); h.st = st; h.sy = sy; h.E = sy[n]; h.atticK = great && n >= 4 ? n - 1 : -1;
  h.zf = d / 2; h.zb = -d / 2; h.zs = st.map(() => 0); if (h.A) h.zs[0] = -h.A;
  if (old && !h.A) { const j = r() < 0.7 ? 0.14 + r() * 0.2 : 0; for (let k = 1; k < n; k++) h.zs[k] = Math.min(0.5, h.zs[k - 1] + (k === 1 || r() < 0.55 ? j : 0)); }
  h.zt = h.zf + h.zs[n - 1]; if (n === 1 && h.A) h.zt = h.zf;
  h.nb = clamp(Math.round(w / L.bay), 1, 5); if (store && h.nb % 2 === 0) h.nb = Math.max(1, h.nb - 1); h.bw = w / h.nb;
  h.di = store ? (h.nb - 1) / 2 : h.shop ? (r() < 0.5 ? 0 : h.nb - 1) : great || villa ? Math.floor(h.nb / 2) : Math.floor(r() * h.nb); if (h.shop && h.nb < 2) h.di = -1;
  h.dw = store ? Math.min(2.5, h.bw - 0.5) : great ? Math.min(1.7, h.bw - 0.7) : Math.min(1.1, h.bw - 0.5); h.dh = store ? 2.9 : great ? 3.0 : villa ? 2.5 : 2.12;
  /* colours */
  h.cWall = lin(pick(L.wall, r())); h.cGround = L.ground ? lin(pick(L.ground, r())) : h.cWall; h.cRoof = lin(pick(TILE, r())); h.paint = pick(L.paint, r()); h.cPaint = lin(PAINT[h.paint]); h.cDoor = lin(PAINT[r() < 0.5 ? h.paint : pick(L.paint, r())]); h.cTrim = lin(old || look === 'farm' ? 0xd9ccb0 : TRIM); h.cAwn = lin(pick([0xb4553e, 0x6f8f96, 0xd9c79c, 0x8d9a72, 0xc9803f], r()));
  /* the roof */
  let roof = ROOFS.includes(spec.roof) ? spec.roof : 'side'; const hipL = !h.pl && (roof === 'hip' || (roof === 'side' && (h.dress.L || r() < 0.12))), hipR = !h.pr && (roof === 'hip' || (roof === 'side' && (h.dress.R || r() < 0.12)));
  if (roof === 'hip') roof = 'side'; h.roof = roof; h.hipL = roof === 'side' && hipL; h.hipR = roof === 'side' && hipR; h.zc = (h.zt + h.zb) / 2; h.dz = (h.zt - h.zb) / 2;
  h.hs = roof === 'front' ? a : Math.min(h.dz, h.hipL && h.hipR ? a - 0.15 : h.hipL || h.hipR ? w * 0.8 : 99); h.rise = roof === 'flat' ? 0 : Math.min(4.6, h.hs * Math.tan(lerp(L.pitch[0], L.pitch[1], r()) * Math.PI / 180)); h.ov = L.eave;
  h.rail = roof === 'flat' ? (great || (villa && r() < 0.6) ? 'balusters' : 'wall') : great && r() < 0.5 && !h.hipL && !h.hipR ? 'balusters' : null; h.top = h.E + (roof === 'flat' ? 1 : h.rise); h.lip = roof === 'flat' || h.rail ? 0 : -0.16 - 0.3 * h.rise / h.hs;   /* a cornice keeps under the eaves that come down over it */
  h.corn = h.atticK > 0 ? sy[h.atticK] : h.E + (h.lip ? -0.16 - 0.74 * h.rise / h.hs - 0.1 : 0);                        /* the great cornice's height */
  /* the windows: a bit each, by bay and storey (`bay + 5 * storey`, the fourth storey's row the last): lit, and how its shutters stand: 0 none, 1 open, 2 half to, 3 shut, 4 open by day and shut by night */
  const bit = (i, k) => 1 << (i + 5 * Math.min(k, 3)); h.bit = bit; h.hasShut = r() < L.shut; h.face = {};
  for (const f of ['F', 'B', 'L', 'R']) {
    const side = f === 'L' || f === 'R', nb = side ? clamp(Math.round(d / (L.bay * 1.15)), 1, 5) : h.nb, full = f === 'F' || h.dress[f], o = { nb, lit: 0, exist: 0, sh: [], full }; h.face[f] = o;
    for (let k = 0; k < n; k++) for (let i = 0; i < nb; i++) {
      const q = r(), l = r(), s = r(), here = f === 'F' ? !(k === 0 && i === h.di) : full ? true : q < (side ? 0.55 : 0.7) * (k ? 1 : 0.7), lit = here && l < 0.5; if (here) o.exist |= bit(i, k); if (lit) o.lit |= bit(i, k);
      o.sh.push(!h.hasShut || k === h.atticK || (k === 0 && great) || (store && k === 0) ? 0 : lit ? (s < 0.75 ? 1 : 2) : s < 0.16 ? 3 : s < 0.3 ? 2 : s < 0.62 ? 4 : 1);
    }
  }
  /* no window where the ground climbs past its sill: at the side and the back of a house on a slope (Session 3763) */
  if (place.ground) for (const f of ['B', 'L', 'R']) { const o = h.face[f], side = f !== 'B', W = side ? d : w; for (let i = 0; i < o.nb; i++) { const u = -W / 2 + (i + 0.5) * W / o.nb, lx = f === 'B' ? -u : f === 'R' ? a + 0.4 : -a - 0.4, lz = f === 'B' ? -d / 2 - 0.4 : f === 'R' ? -u : u, y = place.ground(h.x + lx * h.cs + lz * h.sn, h.z - lx * h.sn + lz * h.cs) - h.F; for (let k = 0; k < Math.min(n, 4); k++) if (y > sy[k] + (k ? 0.65 : 0.95)) { o.exist &= ~bit(i, k); o.lit &= ~bit(i, k); if (o.sh.length > k * o.nb + i) o.sh[k * o.nb + i] = 0; o.full = false; } } }
  /* what stands out over the street: balconies, by storey and bay (`w` half its width) */
  h.balc = []; const bal = (k, x, hw, out, iron) => h.balc.push({ k, x, hw, out, iron });
  if (great && n > 1) { const q = r(); if (q < 0.42) bal(1, 0, a - 0.45, 1.15, false); else if (q < 0.8) bal(1, 0, h.bw * (h.nb % 2 ? 0.5 : 1) + 0.12, 1.15, r() < 0.4); if (n > 3 && r() < 0.35) bal(2, 0, h.bw * (h.nb % 2 ? 0.5 : 1) - 0.1, 1.0, true); }
  else if (villa && n > 1 && r() < 0.55) bal(1, 0, h.bw * (h.nb % 2 ? 0.5 : 1), 1.15, r() < 0.5);
  else if ((old || look === 'sailor') && n > 1) for (let k = 1; k < n; k++) if (r() < 0.3) { const i = Math.floor(r() * h.nb); bal(k, -a + (i + 0.5) * h.bw, Math.min(0.95, h.bw / 2 - 0.05), 0.95, true); }
  /* the ways up outside: a stair along the front to the first floor's own door, where the front stands back for it */
  h.stair = spec.stair && !h.steep && n > 1 && !h.A && w > 5.4 ? { s: r() < 0.5 ? -1 : 1, wide: 1.05 } : null;
  if (h.stair) { const S = h.stair, y = sy[1], z0 = h.zs[1]; S.y = y; { const lx = -S.s * (a - 0.5), z = d / 2 + 0.55; S.y0 = Math.min(0, (place.ground ? place.ground(h.x + lx * h.cs + z * h.sn, h.z - lx * h.sn + z * h.cs) : place.floor) - h.F); } S.n = Math.ceil((y - S.y0) / 0.2); S.run = Math.min(S.n * 0.3, w - 0.3 - Math.max(1.42, h.bw / 2 + 0.62)); S.z0 = 0; S.zd = z0; S.x1 = S.s * (a - 0.12); S.x0 = S.s * (a - Math.max(1.42, h.bw / 2 + 0.62)); S.foot = S.x0 - S.s * S.run; h.di = h.nb > 1 ? (S.s > 0 ? h.nb - 1 : 0) : 0; h.shop = false; const i = S.s > 0 ? h.nb - 1 : 0; S.i = i; h.balc = h.balc.filter((b) => b.k > 1); h.face.F.exist = h.face.F.exist & ~31 | bit(i, 1); }
  /* the door's own steps, from the floor down to the ground before it. An arcade's step runs the whole front */
  { const cx = -a + (Math.max(0, h.di) + 0.5) * h.bw, zz = h.zf + 0.7, at = (lx) => (place.ground ? place.ground(h.x + lx * h.cs + zz * h.sn, h.z - lx * h.sn + zz * h.cs) : place.floor) - h.F, gd = h.A ? Math.min(at(-a + 0.4), at(0), at(a - 0.4)) : at(cx), ns = clamp(Math.ceil((-gd - 0.02) / 0.19), 1, 7);
    h.stoop = { x: h.A ? 0 : cx, hx: h.A ? a : h.dw / 2 + (great ? 0.55 : 0.25), z0: 0, n: ns, rise: Math.max(0.09, (-gd + 0.1) / ns), tread: 0.32 }; if (store) h.stoop.hx = h.dw / 2 + 0.1; }
  if (h.shop) { const top = st[0] - (great ? 0.95 : 0.5); h.sx0 = h.di === 0 ? -a + h.bw + 0.05 : -a + 0.35; h.sx1 = h.di < 0 || h.di === 0 ? a - 0.35 : a - h.bw - 0.05; h.stop = Math.min(top, 3.1); h.awning = !h.A && r() < 0.7 ? { y0: h.stop + 0.28, y1: h.stop - 0.35, out: 1.3 } : null; h.sign = Math.floor(r() * 6); h.signSide = r() < 0.5 ? -1 : 1; }
  /* on the roof */
  h.stacks = []; const nc = spec.chimney ?? (r() < 0.8 ? 1 + (great && r() < 0.6 ? 1 : 0) : 0), s0 = r() < 0.5 ? -1 : 1;
  h.dorm = []; if (roof === 'side' && great && n > 2 && r() < 0.7) for (let i = h.nb > 3 ? 1 : 0; i < h.nb; i += 2) { const x = -a + (i + 0.5) * h.bw; if (x > -a + (h.hipL ? h.hs * 0.8 : 0) && x < a - (h.hipR ? h.hs * 0.8 : 0)) h.dorm.push(x); } else if (roof === 'side' && !store && r() < 0.22 && !h.hipL && !h.hipR) h.dorm.push(0);
  h.altana = spec.altana || (villa && n > 1 && r() < 0.45) || ((h.dress.L !== h.dress.R) && great && r() < 0.75) ? { x: great ? (h.dress.R ? 1 : -1) * (a - 1.75) : 0, z: great ? h.zt - 1.8 : h.zc, hw: great ? 1.45 : 1.55, tall: 2.35 } : null; if (h.altana) { const t = h.altana; t.y = roof === 'flat' ? h.E + 1.0 : great ? h.E + 1.1 : h.top - 0.15; if (great) h.dorm = h.dorm.filter((x) => Math.abs(x - t.x) > 2.6); }
  for (let i = 0; i < nc; i++) { const s = i ? -s0 : s0, x = s * (a - 0.55 - (roof === 'side' && (s < 0 ? h.hipL : h.hipR) ? h.hs * 0.7 : 0)), z = roof === 'flat' ? h.zb + 0.7 : roof === 'front' ? h.zc + (i ? 0.2 : -0.25) * d : h.zc - 0.9; if (h.altana && Math.abs(x - h.altana.x) < 2.2 && Math.abs(z - h.altana.z) < 2.2) continue; h.stacks.push({ x, z, hx: great ? 0.6 : 0.36, hz: 0.38, y0: roofY(h, x, z) - 0.5, y1: Math.max(roofY(h, x, z) + (roof === 'flat' ? 2 : 1.1), h.E + h.rise + (great ? 0.9 : 0.55)) + r() * 0.4 }); }
  h.hut = roof === 'flat' && n > 1 && !h.altana ? { x: -s0 * (a - 1.35), z: h.zb + 1.4, hx: 0.95, hz: 1.15, tall: 2.25 } : null; h.pergola = roof === 'flat' && !h.altana && d > 7 && w > 5 && r() < (villa || old ? 0.6 : 0.25) ? { x: 0, z: h.zt - 1.9, hx: Math.min(2.2, a - 0.6), hz: 1.25 } : null;
  h.vine = (old || villa || look === 'farm') && r() < 0.34 ? { s: r() < 0.5 ? -1 : 1, up: 0.5 + r() * 0.5 } : null; h.pots = r() < (old ? 0.6 : 0.35); h.lamp = !h.stair && r() < 0.5 ? (h.di < h.nb / 2 ? 1 : -1) : 0; h.hood = great ? (r() < 0.5 ? 'pediment' : 'flat') : null; h.arch0 = great ? r() < 0.6 : villa ? r() < 0.6 : store; h.giant = great && n > 2 && r() < 0.4; h.crooked = old ? r() : 0;
  h.pipe = !h.pl === !h.pr && r() < 0.5 ? (r() < 0.5 ? -1 : 1) : 0; if (h.balc.some((b) => b.hw > a * 0.7) || h.stair || h.giant) h.pipe = 0;
  h.yard = spec.yard ? yardPlan(h, spec.yard, place) : null;                                                     /* a garden before the house and beside it, walled (coast-kit.js, `yard`) */
  h.lights = []; { const sx = h.di >= 0 ? -a + (h.di + 0.5) * h.bw + h.lamp * (h.dw / 2 + 0.45) : 0; h.lampAt = h.lamp ? [clamp(sx, -a + 0.35, a - 0.35), Math.min(sy[1] - 0.5, 3.0), h.zs[0] + (great ? 0.9 : 0.75)] : null; }
  return h;
}
/* the garden wall, in lengths of about three metres, each level and stepping with the ground; and its gate, before the door */
function yardPlan(h, y, place) {
  const a = h.w / 2, x0 = -a - (y.left || 0), x1 = a + (y.right || 0), zf = h.zf + y.front, gx = -a + (Math.max(0, h.di) + 0.5) * h.bw, gate = 0.85, at = (x, z) => (place.ground ? place.ground(h.x + x * h.cs + z * h.sn, h.z - x * h.sn + z * h.cs) : place.floor) - h.F, segs = [];
  const run = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(l / 3)); if (l < 0.3) return; for (let i = 0; i < m; i++) { const p = [lerp(ax, bx, i / m), lerp(az, bz, i / m)], q = [lerp(ax, bx, (i + 1) / m), lerp(az, bz, (i + 1) / m)], g = [at(...p), at(...q)]; segs.push([p[0], p[1], q[0], q[1], Math.min(...g) - 0.5, Math.max(...g) + (y.high || 2.0)]); } };
  run(x0, zf, gx - gate, zf); run(gx + gate, zf, x1, zf); if (y.wallL !== false) run(x0, h.zb, x0, zf); if (y.wallR !== false) run(x1, h.zb, x1, zf); if (y.left > 0.4) run(x0, h.zb, -a, h.zb); if (y.right > 0.4) run(a, h.zb, x1, h.zb);
  return { segs, gate: { x: gx, z: zf, half: gate, y: at(gx, zf) }, th: 0.17 };
}
/* how high the roof is over the ground floor at a place in the house's own frame */
export function roofY(h, x, z) {
  if (h.roof === 'flat') return h.E; const a = h.w / 2, t = h.roof === 'front' ? a - Math.abs(x) : Math.min(h.dz - Math.abs(z - h.zc), h.hipL ? x + a : 1e9, h.hipR ? a - x : 1e9);
  return h.E + h.rise * Math.min(t, h.hs) / h.hs;
}
/* what of this house's side `s` its neighbour leaves showing: [z0, z1, y0, y1] each, in the house's own frame */
export function shows(h, s) {
  const o = s < 0 ? h.pl : h.pr, mine = (y) => h.zf + (y > h.sy[1] ? h.zs[slab(h, y)] : h.zs[0]), out = [], ys = [h.lo, h.E]; for (let k = 1; k < h.n; k++) ys.push(h.sy[k]);
  let theirs = () => null; if (o && o.h) { const q = o.h, dy = q.F - h.F, dz = h.zf - o.off - q.zf; for (let k = 1; k <= q.n; k++) ys.push(q.sy[k] + dy); theirs = (y) => (y - dy > q.E - (q.roof === 'flat' ? 0 : 0.12) ? null : [q.zb + dz, q.zf + dz + (y - dy > q.sy[1] ? q.zs[slab(q, y - dy)] : q.zs[0])]); }
  const Y = ys.filter((y) => y >= h.lo - 1e-6 && y <= h.E + 1e-6).sort((p, q) => p - q);
  for (let i = 0; i < Y.length - 1; i++) { if (Y[i + 1] - Y[i] < 0.01) continue; const y = (Y[i] + Y[i + 1]) / 2, z1 = mine(y), T = theirs(y); if (!T) out.push([h.zb, z1, Y[i], Y[i + 1]]); else { if (T[0] > h.zb + 0.02) out.push([h.zb, Math.min(T[0], z1), Y[i], Y[i + 1]]); if (T[1] < z1 - 0.02) out.push([Math.max(T[1], h.zb), z1, Y[i], Y[i + 1]]); } }
  return out;
}
const slab = (h, y) => { let k = 0; while (k < h.n - 1 && y > h.sy[k + 1]) k++; return k; };

/* ---------------- the house to walk past ---------------- */
export function near(P, h) {
  const { w, n, sy, E, L, zf, zb, great } = h, a = w / 2, r = stream(h.seed ^ 0x2545f491); P.home(h); P.sway = 0; P.flag = 0;
  const walls = (k) => P.ink(k ? h.cWall : h.cGround, k ? L.surf : L.gsurf, 0.04), trim = () => P.ink(h.cTrim, M.plain, 0.03);
  /* the front */
  P.frame(0, zf, 0); B.arcade(P, h, walls, trim); wall(P, h, 'F', w, h.nb, walls, trim, (k) => h.zs[k], r);
  P.frame(0, zf, 0); dressing(P, h, walls, trim, r);
  /* the back, and the sides: a side that turns a corner is a front; of another only what its neighbour leaves */
  P.frame(0, zb, 2); wall(P, h, 'B', w, h.nb, walls, trim, () => 0, r); if (h.dress.B) bands(P, h, w, trim, 0, true, true);
  for (const s of [-1, 1]) {
    const o = s < 0 ? h.pl : h.pr, f = s < 0 ? 'L' : 'R', turn = s < 0 ? 3 : 1;
    if (!o) { for (let k = 0; k < n; k++) { const z1 = zf + h.zs[k], W = z1 - zb; P.frame(s * a, (z1 + zb) / 2, turn); wall(P, h, f, W, h.face[f].nb, walls, trim, () => 0, r, k); } P.frame(s * a, h.zc, turn); if (h.dress[f] || great) bands(P, h, h.dz * 2, trim, 0, false, false); }
    else for (const [z0, z1, y0, y1] of shows(h, s)) { P.frame(0, 0, 0); P.ink(h.cWall, L.surf, 0.04); if (s > 0) P.R(z0, z1, y0, y1, a, y0 < 0 ? 0.8 : 0.94, 1); else P.L(z0, z1, y0, y1, -a, y0 < 0 ? 0.8 : 0.94, 1); }
    /* where an upper floor stands out past the one below, its underside at an open end is the floor's own (`dressing`) */
  }
  /* the foot, a course of darker stone into the ground on whichever sides are open */
  P.frame(0, 0, 0); P.ink(L.base, M.ashlar, 0.05); { const z1 = zf + (h.A ? -h.A : 0) + 0.07; P.box(-a - (h.pl ? 0 : 0.07), a + (h.pr ? 0 : 0.07), h.lo, great ? 0.5 : 0.28, zb - 0.07, z1, F_ | K_ | T_ | (h.pl && Math.abs(h.pl.off) < 0.05 ? 0 : L_) | (h.pr && Math.abs(h.pr.off) < 0.05 ? 0 : R_), 0.75); }
  B.roof(P, h, true); for (const s of h.stacks) B.stack(P, h, s); for (const x of h.dorm) B.dormer(P, h, x, true); if (h.altana) B.altana(P, h, true); if (h.yard) B.yard(P, h, true);
  if (h.line) { const l = h.line; P.frame(0, 0, 0); B.laundry(P, l.x0, l.z0, l.x1, l.z1, l.y0, l.y1, 3 + (h.seed & 3)); }
}
/* one storey, or all of them, of one face: piers, what is over and under each opening, and the opening */
function wall(P, h, f, W, nb, walls, trim, zAt, r, only = -1) {
  const { L, sy, st, n, great, store } = h, a = W / 2, bw = W / nb, face = h.face[f], front = f === 'F', back = f === 'B';
  for (let k = only < 0 ? 0 : only; k < (only < 0 ? n : only + 1); k++) {
    const y0 = k ? sy[k] : front && !h.A ? 0 : h.lo, y1 = sy[k + 1], z = zAt(k), attic = k === h.atticK, noble = great && k === 1, ks = k ? 0.95 : 0.86;
    if (front && !h.A && k === 0) { walls(0); P.F(-a, a, h.lo, 0, z, 0.7, 0.86); }
    const ww = Math.min(bw * (store ? 0.34 : 0.44), great ? 1.35 : 1.05), full = face.full, doorHere = front && k === 0; let x = -a;
    const fill = (x1) => { if (x1 > x + 0.001) { walls(k); P.F(x, x1, y0, y1, z, ks, 1); } x = x1; };
    if (doorHere && h.shop) { shop(P, h, z, y1, fill, (v) => { x = v; }, walls, trim); fill(a); continue; }
    for (let i = 0; i < nb; i++) {
      const cx = -a + (i + 0.5) * bw;
      if (doorHere && i === h.di) { fill(cx - h.dw / 2); B.door(P, h, cx, z, y1, walls, trim); x = cx + h.dw / 2; continue; }
      if (store && front && i === (nb - 1) / 2 && k > 0) { fill(cx - 0.85); B.hatch(P, h, cx, z, y0, y1, walls); x = cx + 0.85; continue; }
      if (!(face.exist & h.bit(i, k)) && !(full && k > 3)) continue;
      const up = front && h.stair && k === 1 && i === h.stair.i, onto = front && h.balc.some((b) => b.k === k && Math.abs(cx - b.x) < b.hw), tall = noble || onto || up, lit = !!(face.lit & h.bit(i, k)), arch = (k === 0 && h.arch0 && full) || (h.look === 'hill' && k === 0 && full);
      const u = attic ? ww * 0.8 : up ? 0.95 : ww, sill = sy[k] + (tall ? 0.1 : attic ? 0.75 : k ? (great ? 0.7 : 0.85) : 1.1), head = Math.min(y1 - (noble ? 0.95 : arch ? 0.45 + u / 2 : attic ? 0.6 : 0.5), sill + (tall ? 2.6 : attic ? 1.1 : great ? 2.1 : h.look === 'hill' ? 1.75 : 1.4));
      fill(cx - u / 2); walls(k); if (sill > y0) P.F(cx - u / 2, cx + u / 2, y0, sill, z, ks, 1);
      B.opening(P, h, { cx, u, sill, head, y1, z, lit, arch, full, tall, up, attic, noble, k, sh: face.sh[k * nb + i] || 0, sleep: sleeps(face.lit, i + 5 * Math.min(k, 3)), who: (h.seed >>> (i + k)) & 7, plain: back && !full }, walls, trim); x = cx + u / 2;
      if (h.pots && k > 0 && !tall && full && ((h.seed >>> (i * 3 + k)) & 3) === 1) B.pots(P, cx, sill, z, u);
    }
    fill(a);
  }
}
/* the lines that run along a face: a string at each floor, the great cornice, the corner stones */
function bands(P, h, W, trim, zs, endL, endR) {
  const a = W / 2, { sy, n, great, look } = h, le = endL ? L_ : 0, re = endR ? R_ : 0, z = (k) => (zs ? zs(Math.min(k, n - 1)) : 0), top = h.corn, attic = h.atticK > 0, zt = z(n - 1); trim();
  if (great) {
    P.box(-a, a, sy[1] - 0.2, sy[1] + 0.12, z(1), z(1) + 0.16, F_ | T_ | U_ | le | re, 0.9);
    for (let k = 2; k < n; k++) if (k !== h.atticK) P.box(-a, a, sy[k] - 0.08, sy[k] + 0.08, z(k), z(k) + 0.07, F_ | T_ | U_ | le | re, 0.92);
    /* the great cornice: a frieze, a row of blocks, a shelf over them that throws a shadow a storey long */
    P.box(-a, a, top - 0.62, top - 0.4, zt, zt + 0.1, F_ | U_ | le | re, 0.92); P.box(-a, a, top - 0.2, top - 0.05, zt, zt + 0.62, F_ | U_ | le | re, 0.85).box(-a, a, top - 0.05, top + 0.1, zt, zt + 0.74, F_ | U_ | T_ | le | re, 0.95);
    const m = Math.max(4, Math.round(W / 0.75)); for (let i = 0; i < m; i++) { const x = -a + (i + 0.5) * W / m; P.box(x - 0.11, x + 0.11, top - 0.4, top - 0.2, zt, zt + 0.5, F_ | U_ | L_ | R_, 0.8); }
    if (attic) P.box(-a, a, h.E - 0.24 + h.lip, h.E + 0.02 + h.lip, zt, zt + 0.3, F_ | U_ | T_ | le | re, 0.9);
    if (h.giant && n > 2) { const nb = Math.max(1, Math.round(W / h.bw)); for (let i = 0; i <= nb; i++) { const x = clamp(-a + i * W / nb, -a + 0.24, a - 0.24); P.box(x - 0.2, x + 0.2, sy[1] + 0.12, top - 0.62, z(1), z(1) + 0.1, F_ | L_ | R_, 0.92).box(x - 0.27, x + 0.27, top - 0.95, top - 0.62, z(1), z(1) + 0.17, F_ | L_ | R_ | U_, 0.9); } }
  } else if (look === 'store') { P.box(-a, a, sy[1] - 0.1, sy[1] + 0.1, z(1), z(1) + 0.08, F_ | T_ | U_ | le | re, 0.9); if (h.roof !== 'front') P.box(-a, a, h.E - 0.3 + h.lip, h.E + h.lip, zt, zt + 0.2, F_ | U_ | le | re, 0.9); }
  else { /* small houses: a coved plaster band under the eaves, in two steps; a string at the first floor on some */
    if (look === 'hill') P.box(-a, a, sy[1] - 0.08, sy[1] + 0.08, z(1), z(1) + 0.07, F_ | T_ | U_ | le | re, 0.92);
    if (h.roof !== 'front') P.box(-a, a, h.E - 0.34 + h.lip, h.E - 0.18 + h.lip, zt, zt + 0.12, F_ | U_ | le | re, 0.88).box(-a, a, h.E - 0.18 + h.lip, h.E - 0.02 + h.lip, zt, zt + 0.26, F_ | U_ | (h.roof === 'flat' ? T_ : 0) | le | re, 0.9); }
}
/* all that is on the front besides its openings */
function dressing(P, h, walls, trim, r) {
  const { w, n, sy, zs, great, look } = h, a = w / 2, same = (o) => o && o.h && Math.abs(o.h.F + o.h.E - h.F - h.E) < 0.05 && Math.abs(o.off) < 0.02 && o.h.look === h.look;
  bands(P, h, w, trim, (k) => zs[k], !same(h.pl), !same(h.pr));
  for (let k = 1; k < n; k++) { const z0 = k === 1 && h.A ? 0 : zs[k - 1], z1 = zs[k]; if (z1 > z0 + 0.02) { walls(k); P.U(-a, a, z0, z1, sy[k], 0.5); if (k === 1) { trim(); const m = Math.max(2, Math.round(w / 1.1)); for (let i = 0; i <= m; i++) { const x = clamp(-a + i * w / m, -a + 0.12, a - 0.12); B.corbel(P, x, 0.09, z0, z1, sy[k], 0.45); } } } }
  if (look !== 'old' && look !== 'farm' && look !== 'sailor') { trim(); for (const s of [-1, 1]) if (!(s < 0 ? h.pl : h.pr) && !h.giant) for (let y = h.A ? sy[1] + 0.2 : 0.55, i = 0; y < h.E - 0.9; y += 0.44, i++) { const l = i & 1 ? 0.3 : 0.48, z = zs[slab(h, y + 0.2)], x0 = s < 0 ? -a - 0.03 : a - l; P.box(x0, x0 + l + 0.03, y, y + 0.4, z, z + 0.045, F_ | (s < 0 ? L_ | R_ : R_ | L_) | T_, 0.95); } }
  for (const b of h.balc) B.balcony(P, h, b, sy[b.k], zs[b.k]);
  if (h.stair) B.stair(P, h); if (h.awning) B.awning(P, h); if (h.shop && h.sign >= 0) B.sign(P, h, h.signSide * (a - 0.45), Math.min(sy[1] - 0.25, 3.55), h.A ? -h.A : zs[0]);
  if (h.lampAt) B.lamp(P, h, h.lampAt); if (h.vine) B.vine(P, h, r); if (h.pipe) { P.ink(IRON, M.plain, 0.04); const x = h.pipe * (a - 0.2); for (let k = h.A ? 1 : 0; k < n; k++) P.box(x - 0.05, x + 0.05, k ? sy[k] : 0.2, sy[k + 1] - (k === n - 1 ? 0.6 : 0), zs[k], zs[k] + 0.1, F_ | L_ | R_, 0.9); }
  /* the steps at the door */
  const s = h.stoop; P.ink(h.L.base, M.ashlar, 0.05); for (let i = 0; i < s.n; i++) P.box(s.x - s.hx, s.x + s.hx, -s.rise * (i + 1) - (i === s.n - 1 ? 0.5 : 0), -s.rise * i, h.A || h.stair ? -0.2 : zs[0] - 0.24, s.tread * (i + 1) - (h.A ? 0.14 : 0), F_ | L_ | R_ | T_, 0.9);
}
/* a shop's front: the door at one end, the rest one framed opening of panes over a board to show things on */
function shop(P, h, z, y1, fill, jump, walls, trim) {
  const a = h.w / 2, dx = -a + (h.di + 0.5) * h.bw, s0 = h.sx0, s1 = h.sx1, top = h.stop, ris = 0.72, zi = z - 0.24, door = () => { fill(dx - h.dw / 2); B.door(P, h, dx, z, y1, walls, trim); jump(dx + h.dw / 2); };
  if (h.di === 0) door(); fill(s0); walls(0); P.F(s0, s1, h.A ? h.lo : 0, ris, z, 0.86, 0.95).F(s0, s1, top, y1, z); P.ink(h.cGround, M.plain, 0.02).L(zi, z, ris, top, s1, 0.5, 0.6).R(zi, z, ris, top, s0, 0.5, 0.6).U(s0, s1, zi, z, top, 0.45); P.ink(h.cDoor, M.wood).box(s0, s1, ris - 0.07, ris, zi, z + 0.14, F_ | T_ | L_ | R_, 0.9);
  P.flag = 32 + 70 + (h.seed >>> 7) % 90; /* a shop shuts when it is late */ P.ink([0.1, 0.125, 0.15], M.window, 0).F(s0, s1, ris, top, zi); P.flag = 0; const np = Math.max(2, Math.round((s1 - s0) / 0.7)); P.ink(h.cDoor, M.wood, 0.03); for (let i = 0; i <= np; i++) { const x = s0 + (s1 - s0) * i / np; P.F(x - 0.03, x + 0.03, ris, top, zi + 0.03); } P.F(s0, s1, top - 0.65, top - 0.59, zi + 0.03); P.box(s0 - 0.12, s1 + 0.12, top, top + 0.42, z, z + 0.08, F_ | U_ | L_ | R_ | T_, 0.9);
  B.wares(P, h, s0, s1, ris, z); jump(s1); if (h.di > 0) door();
}

/* ---------------- the house from afar ---------------- */
export function far(P, h) {
  const { w, E, n, zf, zb, zt } = h, a = w / 2, k = 0.9, top = h.roof === 'flat' ? E + 0.95 : E, mix = [0, 1, 2].map((i) => (h.cWall[i] * (n - 1) + h.cGround[i]) / n * k); P.home(h);
  const none = () => { P.m0 = P.m1 = P.u0 = P.u1 = P.v0 = P.v1 = 0; }, pat = (f, y0, y1) => { const o = h.face[f]; P.m0 = o.lit; P.m1 = o.exist + (h.hasShut && !h.store ? h.paint : 0) * 1048576; P.u0 = 0; P.u1 = o.nb; const at = (y) => { let q = 0; while (q < n - 1 && y > h.sy[q + 1]) q++; return q + (y - h.sy[q]) / h.st[q]; }; P.v0 = at(y0); P.v1 = at(y1); };
  P.ink(mix, 0, 0.03); const y = h.A ? h.sy[1] : h.lo; pat('F', Math.max(y, 0) + 0.001, E); if (!h.A) { none(); P.F(-a, a, h.lo, 0, zt, 0.75, 0.84); pat('F', 0, E); } P.F(-a, a, h.A ? y : 0, E, zt, 0.86, 1);
  if (h.A) { const o = h.face.F; P.m0 = 0; P.m1 = (1 << o.nb) - 1; P.u0 = 0; P.u1 = o.nb; P.v0 = 0.2; P.v1 = 0.98; P.F(-a, a, h.lo, y, zf, 0.8, 0.95); }
  pat('B', 0, E); P.K(-a, a, 0, E, zb, 0.86, 1); none(); P.K(-a, a, h.lo, 0, zb, 0.75, 0.84);
  for (const s of [-1, 1]) { const o = s < 0 ? h.pl : h.pr, side = (z0, z1, y0, y1) => (s > 0 ? P.R(z0, z1, y0, y1, a, 0.84, 1) : P.L(z0, z1, y0, y1, -a, 0.84, 1));
    if (!o) { none(); side(zb, zt, h.lo, 0); pat(s < 0 ? 'L' : 'R', 0, E); side(zb, zt, 0, E); } else if (o.h) { none(); const t = clamp(o.h.F + o.h.E - h.F, h.lo, E); if (E - t > 0.3) side(zb, zt, t, E); const z1 = zf - o.off; if (zt - z1 > 0.4 && t > h.lo) side(z1, zt, h.lo, t); } else { none(); side(zb, zt, h.lo, E); } }
  none(); if (h.roof === 'flat') { P.box(-a, a, E, top, zb, zt, SIDES, 0.95); P.F(-a, a, E, top, zb + 0.2, 0.8, 0.8).K(-a, a, E, top, zt - 0.2, 0.8, 0.8).R(zb, zt, E, top, -a + 0.2, 0.8, 0.8).L(zb, zt, E, top, a - 0.2, 0.8, 0.8); }
  if (h.great) { P.ink(h.cTrim, 0, 0.02); const c = h.corn; P.box(-a, a, c - 0.35, c + 0.1, zt, zt + 0.7, F_ | U_ | T_, 0.75); }
  B.roof(P, h, false); for (const x of h.dorm) B.dormer(P, h, x, false); P.ink(mix, 0, 0.03); for (const s of h.stacks) P.box(s.x - s.hx, s.x + s.hx, s.y0 + 0.3, s.y1 + 0.3, s.z - s.hz, s.z + s.hz, SIDES | T_, 0.8);
  if (h.altana) B.altana(P, h, false); if (h.hut) { const t = h.hut; P.box(t.x - t.hx, t.x + t.hx, E, E + t.tall, t.z - t.hz, t.z + t.hz, SIDES, 0.9); P.ink(h.cRoof, 0, 0.05).T(t.x - t.hx - 0.1, t.x + t.hx + 0.1, t.z - t.hz - 0.1, t.z + t.hz + 0.1, E + t.tall, 0.8); } if (h.yard) B.yard(P, h, false);
}

/* ---------------- what is solid ----------------
   `boxes`: what stops a body, each [lx, lz, hx, hz, y0, y1], in the house's frame and the world's heights.
   `tops`: what holds one up, each { lx, lz, hx, hz, y(x, z), k }. `k` is the storey it belongs to: a floor of the zone
   answers with one height at a place, so what may lie over something else is on a layer of its own: 0 the roof and all that is
   on it, 1 the ground's (steps, arcades), 2 to 5 the balconies and landings of the first floor and those over it */
export function solids(h) {
  const { w, d, E, F, zf, zb, sy, st, zs, n, zc, dz, roof } = h, a = w / 2, boxes = [], tops = [], box = (x0, x1, z0, z1, y0, y1) => boxes.push([(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, F + y0, F + y1]), top = (x0, x1, z0, z1, y, k = 0) => tops.push({ lx: (x0 + x1) / 2, lz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y: typeof y === 'function' ? y : () => F + y, k });
  let from = 0; for (let k = 1; k <= n; k++) if (k === n || Math.abs(zs[k] - zs[from]) > 0.01) { box(-a, a, zb, zf + zs[from], from ? sy[from] : h.lo - 1.5, sy[k]); from = k; }
  if (h.A) { const { hx, th } = B.PIER; for (let i = 0; i <= h.nb; i++) { const x = -a + i * h.bw, x0 = Math.max(-a, x - hx), x1 = Math.min(a, x + hx); box(x0, x1, zf - th, zf, h.lo, st[0]); } top(-a, a, zf - h.A - 0.05, zf + 0.18, 0, 1); }
  /* the roof: under its slopes boxes one inside the next, each a little under the tiles at its own edge */
  if (roof === 'flat') { top(-a, a, zb, zf + zs[n - 1], 0 + E); const t = 0.24, y = E + 0.95, z1 = zf + zs[n - 1]; for (const [x0, x1, p, q] of [[-a, a, z1 - t, z1], [-a, a, zb, zb + t], [-a, -a + t, zb, z1], [a - t, a, zb, z1]]) { box(x0, x1, p, q, E, y); top(x0, x1, p, q, y); } }
  else { const N = clamp(Math.ceil(h.hs / 0.6), 4, 9); for (let i = 1; i <= N; i++) { const t = h.hs * 0.97 * i / N, u = roof === 'front' ? [t, t, 0] : [h.hipL ? t : 0, h.hipR ? t : 0, t]; box(-a + u[0], a - u[1], zc - dz + u[2], zc + dz - u[2], E - 0.2, E + h.rise * t / h.hs - 0.08); }
    const o = h.ov * 0.8, side = (hip, party) => (party ? 0 : hip || roof === 'front' ? o : 0.2), l = side(h.hipL, h.pl), q = side(h.hipR, h.pr); tops.push({ lx: (q - l) / 2, lz: zc, hx: a + (q + l) / 2, hz: dz + (roof === 'front' ? 0.15 : o), y: (x, z) => F + roofY(h, x, z), k: 0 });
    if (h.rail) { const z1 = zf + zs[n - 1]; box(-a, a, z1, z1 + 0.24, E, E + 0.95); top(-a, a, z1 - 0.02, z1 + 0.26, E + 0.95); } }
  if (h.great) { const c = h.corn + 0.1, z1 = zf + zs[n - 1], k = h.atticK > 0 ? Math.min(5, h.atticK + 1) : 0, shelf = (x0, x1, p, q) => { top(x0, x1, p, q, c, k); box(x0, x1, p, q, c - 0.4, c - 0.02); }; shelf(-a, a, z1, z1 + 0.72); if (h.dress.B) shelf(-a, a, zb - 0.72, zb); if (!h.pl) shelf(-a - 0.72, -a, zb, z1); if (!h.pr) shelf(a, a + 0.72, zb, z1); }
  for (const b of h.balc) { const y = sy[b.k], z = zf + zs[b.k], t = 0.09; top(b.x - b.hw, b.x + b.hw, z, z + b.out, y, b.k + 1); box(b.x - b.hw, b.x + b.hw, z, z + b.out, y - 0.2, y - 0.02); box(b.x - b.hw, b.x + b.hw, z + b.out - t, z + b.out, y, y + 0.92); box(b.x - b.hw, b.x - b.hw + t, z, z + b.out, y, y + 0.92); box(b.x + b.hw - t, b.x + b.hw, z, z + b.out, y, y + 0.92); }
  if (h.stair) { const S = h.stair, z0 = zf, z1 = zf + S.wide, lo = Math.min(S.foot, S.x0), hi = Math.max(S.foot, S.x0), Y = (x) => S.y0 + (S.y - S.y0) * clamp((x - S.foot) / (S.x0 - S.foot), 0, 1), l0 = Math.min(S.x0, S.x1), l1 = Math.max(S.x0, S.x1);
    top(lo, hi, z0, z1, (x) => F + Y(x), 2); top(l0, l1, z0, z1, S.y, 2); box(l0, l1, z0, z1, S.y - 0.22, S.y - 0.03); const m = 7; for (let i = 0; i < m; i++) { const p = S.foot + (S.x0 - S.foot) * i / m, q = S.foot + (S.x0 - S.foot) * (i + 1) / m, y = Y(p) - 0.04; box(Math.min(p, q), Math.max(p, q), z0, z1, h.lo, y); }
    box(l0, l1, z1 - 0.07, z1, S.y, S.y + 0.9); box(S.s > 0 ? S.x1 - 0.07 : S.x1, S.s > 0 ? S.x1 : S.x1 + 0.07, z0, z1, S.y, S.y + 0.9); { const q = S.x1 - S.s * 0.16; box(Math.min(S.x1, q), Math.max(S.x1, q), z1 - 0.3, z1, h.lo, S.y - 0.2); } }
  if (h.awning) { const A = h.awning, z0 = zf + 0.08; top(h.sx0, h.sx1, z0, zf + A.out, (x, z) => F + A.y0 - (A.y0 - A.y1) * clamp((z - z0) / (A.out - 0.08), 0, 1), 2); }
  for (const s of h.stacks) { box(s.x - s.hx, s.x + s.hx, s.z - s.hz, s.z + s.hz, s.y0, s.y1 + 0.35); top(s.x - s.hx - 0.08, s.x + s.hx + 0.08, s.z - s.hz - 0.08, s.z + s.hz + 0.08, s.y1 + 0.4); }
  for (const x of h.dorm) { const D = B.dormerAt(h, x), q = B.DORMER.hw; box(x - q, x + q, D.ze, D.z1, D.yb - 0.4, D.yt - 0.12); top(x - q - 0.14, x + q + 0.14, D.ze, D.z1 + 0.16, (lx, lz) => Math.max(F + roofY(h, lx, lz), F + D.yt - 0.1 + (D.yr - D.yt + 0.12) * (1 - Math.abs(lx - x) / (q + 0.14)))); }
  if (h.hut) { const t = h.hut; box(t.x - t.hx, t.x + t.hx, t.z - t.hz, t.z + t.hz, E, E + t.tall - 0.02); top(t.x - t.hx - 0.12, t.x + t.hx + 0.12, t.z - t.hz - 0.12, t.z + t.hz + 0.12, (x, z) => F + E + t.tall + 0.32 - 0.32 * (z - t.z + t.hz) / (2 * t.hz)); }
  if (h.pergola) { const t = h.pergola; for (const s of [-1, 1]) for (const e of [-1, 1]) box(t.x + s * t.hx - 0.08, t.x + s * t.hx + 0.08, t.z + e * t.hz - 0.08, t.z + e * t.hz + 0.08, E, E + 2.25); }
  if (h.altana) { const t = h.altana, q = t.hw, y = t.y; box(t.x - q, t.x + q, t.z - q, t.z + q, E - 0.2, y - 0.02); top(t.x - q - 0.1, t.x + q + 0.1, t.z - q - 0.1, t.z + q + 0.1, y); for (const s of [-1, 1]) for (const e of [-1, 1]) box(t.x + s * (q - 0.18) - 0.18, t.x + s * (q - 0.18) + 0.18, t.z + e * (q - 0.18) - 0.18, t.z + e * (q - 0.18) + 0.18, y, y + t.tall); box(t.x - q, t.x + q, t.z - q, t.z + q, y + t.tall - 0.25, y + t.tall); top(t.x - q - 0.3, t.x + q + 0.3, t.z - q - 0.3, t.z + q + 0.3, (x, z) => F + y + t.tall + 0.9 * (1 - Math.max(Math.abs(x - t.x), Math.abs(z - t.z)) / (q + 0.3)), 5); }
  { const s = h.stoop; if (!h.A) top(s.x - s.hx, s.x + s.hx, zf + zs[0], zf + s.tread * s.n, (x, z) => F - s.rise * clamp(Math.ceil((z - zf) / s.tread) - 1, 0, s.n - 1) + 0.01, 1); else if (s.n > 1) top(-a, a, zf + 0.18, zf + s.tread * s.n - 0.14, (x, z) => F - s.rise * clamp(Math.ceil((z - zf + 0.14) / s.tread) - 1, 0, s.n - 1), 1); }
  /* under the door's steps, so that a tall flight is not walked into from beside it: each a little lower than its tread, or they would stop one who climbs them (Session 3748) */
  { const s = h.stoop, low = Math.max(s.rise + 0.06, s.rise * 2 - 0.3); if (!h.A) for (let i = 0; i < s.n; i++) if (s.rise * (s.n - i) - low > 0.35) box(s.x - s.hx, s.x + s.hx, zf + zs[0] + s.tread * i, zf + zs[0] + s.tread * (i + 1), -s.rise * s.n - 0.5, -s.rise * i - low); }
  if (h.yard) B.yardSolid(h, box, top);
  return { boxes, tops };
}
