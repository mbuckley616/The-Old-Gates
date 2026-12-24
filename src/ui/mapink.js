/* A region's map in ink and wash (Session 3492). The vale's map was drawn by a list of the vale's own things; this is
   the same hand working from a region's definition, so that a new region has a map for nothing: its land (heightAt),
   its wood (forestAt, and `close` where the wood is old and close), its water (the sea at 0 and, with a definition's
   `water`, a river at its own level), its `river`, its `brook`, its `roads`, and whatever its builders marked on it
   (world/mapmarks.js). What only one region has is handed in as `extra.ink` (the vale's houses and sites, ui/panels.js).
   The vale's sheet is, to the pixel, what it was before this file: every rule added here is asked of the definition
   (`water`, `close`, `brook`, `high`), and the vale's has none of them.
   A map is drawn from the land that is loaded. For a region that is not, `inkOf` loads its land into the grids, draws,
   and loads the first one back: the grids are the same to the bit afterwards (the `saves` suite hashes them), and
   nothing that is drawn from them is made again. That is seconds, so it is the way of last resort: a region's sheet is
   inked as its land is about to be put away ('leave', world/regions.js; a third of a second behind the fade that is
   already there), and one who walked here this sitting turns the page for nothing. A sheet is kept until the page is
   reloaded. */
import { G } from '../game/ctx.js';
import * as Land from '../world/land.js';
import { REGIONS } from '../world/regions.js';
import { mapOf, LETTERED } from '../world/mapmarks.js';

export const MAPN = 640;
const SIZE = Land.SIZE, HALF = SIZE / 2;
const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const hsh = (i, j) => { let n = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const vnz = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1);
  const s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
  return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
};
const INK = 'rgba(46,28,12,.9)', PAPER = 'rgba(232,214,170,.9)';

/* the signs: each drawn at (x, y) on the sheet, in ink, a few pixels across */
const SIGN = {
  town(g, x, y) { for (const [dx, dy, w, d, a] of [[-4.6, -2.2, 4.2, 3, 0.2], [1.2, -3.6, 4.6, 3, -0.15], [3.4, 1.6, 3.6, 2.8, 0.5], [-2.4, 2.6, 4.4, 3, -0.3], [-7.2, 2.2, 3, 2.4, 0.1]]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.fillRect(-w / 2, -d / 2, w, d); g.restore(); } },
  post(g, x, y) { g.lineWidth = 1.3; g.strokeRect(x - 3.6, y - 3.6, 7.2, 7.2); g.fillRect(x - 1.5, y - 1.5, 3, 3); g.lineWidth = 1; },
  fort(g, x, y) { g.fillRect(x - 1.9, y - 5, 3.8, 7.4); g.fillRect(x - 3, y - 6.4, 6, 1.8); g.beginPath(); g.arc(x, y + 1, 6.2, 0.5, Math.PI - 0.5); g.stroke(); },
  stones(g, x, y) { for (let q = 0; q < 7; q++) { const a = q / 7 * 6.2832; g.fillRect(x + Math.sin(a) * 4.6 - 0.9, y - Math.cos(a) * 4.6 - 1.3, 1.8, 2.6); } },
  gate(g, x, y) {
    g.beginPath(); g.moveTo(x - 4, y + 2.4); g.lineTo(x - 4, y - 2); g.arc(x, y - 2, 4, Math.PI, 0); g.lineTo(x + 4, y + 2.4); g.closePath(); g.fill();
    g.fillStyle = PAPER; g.beginPath(); g.moveTo(x - 1.7, y + 2.4); g.lineTo(x - 1.7, y - 1.6); g.arc(x, y - 1.6, 1.7, Math.PI, 0); g.lineTo(x + 1.7, y + 2.4); g.closePath(); g.fill(); g.fillStyle = INK;
  },
  cave(g, x, y) { g.beginPath(); g.moveTo(x - 4.2, y + 2.4); g.arc(x, y + 2.4, 4.2, Math.PI, 0); g.closePath(); g.fill(); },
  shrine(g, x, y) { g.fillRect(x - 1.5, y - 0.6, 3, 3.2); g.beginPath(); g.moveTo(x, y - 5.4); g.lineTo(x, y - 0.6); g.moveTo(x - 1.7, y - 3.7); g.lineTo(x + 1.7, y - 3.7); g.stroke(); },
  camp(g, x, y) { g.beginPath(); g.moveTo(x - 3.2, y + 2); g.lineTo(x, y - 2.8); g.lineTo(x + 3.2, y + 2); g.closePath(); g.fill(); },
  falls(g, x, y) { g.beginPath(); for (const dx of [-2.2, 0, 2.2]) { g.moveTo(x + dx, y - 2.6); g.lineTo(x + dx, y + 2.6); } g.stroke(); },
  bridge(g, x, y, m, X) {
    const to = m.to || [m.x, m.z], x2 = X(to[0]), y2 = X(to[1]), l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l * 2, ny = (x2 - x) / l * 2;
    g.strokeStyle = PAPER; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(x2 + nx, y2 + ny); g.moveTo(x - nx, y - ny); g.lineTo(x2 - nx, y2 - ny); g.stroke(); g.lineWidth = 1;
  },
  way(g, x, y, m) { g.save(); g.translate(x, y); g.rotate(-(m.yaw || 0)); g.beginPath(); g.moveTo(0, -6); g.lineTo(3.6, 0); g.lineTo(1.2, 0); g.lineTo(1.2, 5); g.lineTo(-1.2, 5); g.lineTo(-1.2, 0); g.lineTo(-3.6, 0); g.closePath(); g.fill(); g.restore(); },
};
export const signed = (m) => !LETTERED[m.kind];

// A region in ink and wash, drawn once from the land that is loaded: a wash for the ground laid pixel by pixel, then the pen over it.
export function inkRegion(cv, def, extra) {
  const n = MAPN, k = SIZE / n, g = cv.getContext('2d'), heightAt = Land.heightAt, forestAt = Land.forestAt, maskAt = Land.maskAt;
  const high = def.high || 0, wet = def.water, close = def.close;
  const H = new Float32Array(n * n);
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) H[o] = heightAt((i + 0.5) * k - HALF, (j + 0.5) * k - HALF);
  /* where the water's top is: the sea's, 0, or a river's that lies at a height (a definition's `water`) */
  let W = null;
  if (wet) { W = new Float32Array(n * n); for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) W[o] = Math.max(0, wet((i + 0.5) * k - HALF, (j + 0.5) * k - HALF)); }
  const wAt = W ? (o) => W[o] : () => 0;
  const fn = 160, fk = SIZE / fn, fc = n / fn, F = new Float32Array(fn * fn), C = close ? new Float32Array(fn * fn) : null;
  for (let j = 0, o = 0; j < fn; j++) for (let i = 0; i < fn; i++, o++) { const x = (i + 0.5) * fk - HALF, z = (j + 0.5) * fk - HALF; F[o] = forestAt(x, z); if (C) C[o] = F[o] > 0.3 ? sat(close(x, z)) : 0; }
  const lerpF = (A, i, j) => {
    const fx = Math.min(fn - 1.001, Math.max(0, (i + 0.5) / fc - 0.5)), fy = Math.min(fn - 1.001, Math.max(0, (j + 0.5) / fc - 0.5));
    const a = Math.floor(fx), c = Math.floor(fy), u = fx - a, v = fy - c, q = c * fn + a;
    return (A[q] * (1 - u) + A[q + 1] * u) * (1 - v) + (A[q + fn] * (1 - u) + A[q + fn + 1] * u) * v;
  };
  const fAt = (i, j) => lerpF(F, i, j);

  // the wash
  const img = g.createImageData(n, n), px = img.data;
  let masks = true;
  for (let j = 0, o = 0; j < n; j++) for (let i = 0; i < n; i++, o++) {
    const ol = i ? o - 1 : o, or = i < n - 1 ? o + 1 : o, ou = j ? o - n : o, od = j < n - 1 ? o + n : o;
    const hh = H[o], hl = H[ol], hr = H[or], hu = H[ou], hd = H[od], lv = wAt(o);
    let r, gr, b;
    if (hh < lv) {
      const dp = sat((lv - hh) / (lv > 0 ? 2.2 : 9));
      r = 168 - 48 * dp; gr = 182 - 38 * dp; b = 176 - 22 * dp;
      if (hl >= wAt(ol) || hr >= wAt(or) || hu >= wAt(ou) || hd >= wAt(od)) { r += (58 - r) * 0.78; gr += (78 - gr) * 0.78; b += (90 - b) * 0.78; }
      else if (j % 6 === 0 && dp > 0.1 && dp < 0.8 && hsh(i >> 3, j) > 0.42) { r += (70 - r) * 0.2; gr += (92 - gr) * 0.2; b += (106 - b) * 0.2; }
    } else {
      const he = hh - high;
      const sx = (hr - hl) / (2 * k), sz = (hd - hu) / (2 * k), sl = Math.hypot(sx, sz), lit = (sx + sz) * 0.5, e = sat(he / 150);
      let t = (1 - sat(he / 40)) * 0.16;
      r = 224; gr = 204; b = 156;
      r += (198 - r) * t; gr += (190 - gr) * t; b += (132 - b) * t;
      t = e * 0.8; r += (243 - r) * t; gr += (231 - gr) * t; b += (200 - b) * t;
      const f = fAt(i, j);
      if (f > 0.25) { t = sat((f - 0.25) * 1.6) * 0.42; r += (146 - r) * t; gr += (146 - gr) * t; b += (92 - b) * t; }
      /* the close wood, darker and greener than the open */
      if (C) { const c = lerpF(C, i, j); if (c > 0.02) { t = c * 0.5; r += (104 - r) * t; gr += (118 - gr) * t; b += (70 - b) * t; } }
      if (masks) {
        try {
          const x = (i + 0.5) * k - HALF, z = (j + 0.5) * k - HALF, crop = maskAt(x, z, 2), trod = maskAt(x, z, 1);
          if (crop > 0.05) { t = crop * 0.75; r += (236 - r) * t; gr += (206 - gr) * t; b += (112 - b) * t; }
          if (trod > 0.05) { t = trod * 0.3; r += (204 - r) * t; gr += (186 - gr) * t; b += (150 - b) * t; }
        } catch (err) { masks = false; }
      }
      // light falls from the north-west; steep ground is inked darker whichever way it faces
      t = Math.min(0.5, (lit < 0 ? Math.min(0.36, -lit * 0.9) : 0) + Math.min(0.26, sl * 0.14));
      r += (92 - r) * t; gr += (60 - gr) * t; b += (28 - b) * t;
      if (lit > 0) { t = Math.min(0.14, lit * 0.35); r += (250 - r) * t; gr += (240 - gr) * t; b += (214 - b) * t; }
    }
    const m = (0.93 + 0.1 * (vnz(i / 64, j / 64) * 0.6 + vnz(i / 19 + 40, j / 19) * 0.4)) * (0.975 + 0.05 * hsh(i, j)), q = o * 4;
    px[q] = r * m; px[q + 1] = gr * m; px[q + 2] = b * m; px[q + 3] = 255;
  }
  g.putImageData(img, 0, 0);

  const X = (x) => (x + HALF) / k;
  const trace = (pts) => { g.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) g.lineTo(X(pts[i].x), X(pts[i].z)); else g.moveTo(X(pts[i].x), X(pts[i].z)); } };
  g.lineCap = 'round'; g.lineJoin = 'round';

  // hachures: short strokes running downhill, heavier where the ground is steeper
  const hach = [[], [], []];
  for (let j = 4; j < n - 4; j += 5) for (let i = 4; i < n - 4; i += 5) {
    const x = i + Math.round((hsh(i, j) - 0.5) * 4), y = j + Math.round((hsh(j, i + 7) - 0.5) * 4), o = y * n + x;
    if (H[o] - wAt(o) < 0.3) continue;
    const sx = (H[o + 1] - H[o - 1]) / (2 * k), sz = (H[o + n] - H[o - n]) / (2 * k), sl = Math.hypot(sx, sz);
    if (sl < 0.22) continue;
    const len = Math.min(6.5, 1.5 + sl * 4);
    hach[sl > 0.9 ? 2 : sl > 0.45 ? 1 : 0].push(x, y, x - sx / sl * len, y - sz / sl * len);
  }
  hach.forEach((a, w) => {
    g.strokeStyle = 'rgba(64,40,16,' + [0.17, 0.3, 0.42][w] + ')'; g.lineWidth = [0.7, 0.8, 0.95][w];
    g.beginPath(); for (let q = 0; q < a.length; q += 4) { g.moveTo(a[q], a[q + 1]); g.lineTo(a[q + 2], a[q + 3]); } g.stroke();
  });

  // the woods: a stipple, and here and there the crown of a tree
  const isClose = (i, j) => C && C[j * fn + i] > 0.5;
  g.fillStyle = 'rgba(62,74,34,.5)';
  for (let j = 0; j < fn; j++) for (let i = 0; i < fn; i++) {
    const f = F[j * fn + i];
    if (f > 0.4 && hsh(i + 91, j + 17) < (f - 0.25) * 1.25) g.fillRect((i + hsh(i, j + 33)) * fc, (j + hsh(i + 5, j)) * fc, 1.3, 1.3);
  }
  g.strokeStyle = 'rgba(56,60,28,.6)'; g.lineWidth = 0.8; g.beginPath();
  for (let j = 1; j < fn; j += 3) for (let i = 1; i < fn; i += 3) {
    if (F[j * fn + i] < 0.55 || hsh(i, j + 3) < 0.25 || isClose(i, j)) continue;
    const x = (i + hsh(i + 2, j) * 2) * fc, y = (j + hsh(i, j + 9) * 2) * fc;
    g.moveTo(x - 2.3, y); g.arc(x, y, 2.3, Math.PI, 0); g.moveTo(x, y); g.lineTo(x, y + 2.2);
  }
  g.stroke();
  /* and the close wood: tall dark trees standing shoulder to shoulder */
  if (C) {
    g.fillStyle = 'rgba(44,58,26,.78)'; g.beginPath();
    for (let j = 0; j < fn; j += 2) for (let i = (j >> 1) & 1; i < fn; i += 2) {
      if (!isClose(i, j) || F[j * fn + i] < 0.45 || hsh(i + 13, j + 5) < 0.14) continue;
      const x = (i + 0.2 + hsh(i + 2, j) * 1.5) * fc, y = (j + 0.4 + hsh(i, j + 9) * 1.5) * fc, s = 2.1 + hsh(i + 7, j + 3) * 1.1;
      g.moveTo(x, y - s * 1.7); g.lineTo(x + s, y + s * 0.6); g.lineTo(x - s, y + s * 0.6); g.closePath();
    }
    g.fill();
  }

  // the river, then the roads over it
  /* (with water at a height, a river is inked only where its water lies: An Dearg rises from rock and goes under it) */
  const runs = (line) => {
    if (!wet || !line) return line ? [line] : [];
    const out = []; let cur = null;
    for (const p of line) { const on = Math.abs(p.x) <= HALF && Math.abs(p.z) <= HALF && wet(p.x, p.z) > heightAt(p.x, p.z) - 0.3; if (on) { if (!cur) out.push(cur = []); cur.push(p); } else cur = null; }
    return out.filter((r) => r.length > 1);
  };
  for (const r of runs(def.river)) {
    trace(r); g.strokeStyle = 'rgba(126,150,158,.5)'; g.lineWidth = 3.2; g.stroke();
    g.strokeStyle = 'rgba(48,70,84,.6)'; g.lineWidth = 0.9; g.stroke();
  }
  for (const r of runs(def.brook)) { trace(r); g.strokeStyle = 'rgba(126,150,158,.6)'; g.lineWidth = 2; g.stroke(); g.strokeStyle = 'rgba(48,70,84,.62)'; g.lineWidth = 0.7; g.stroke(); }
  for (const name in def.roads) {
    const main = name === 'main';
    /* (through close wood a road is given more paper under it, or its dashes are lost among the trees) */
    if (C) { trace(def.roads[name]); g.setLineDash([]); g.strokeStyle = 'rgba(234,217,174,.7)'; g.lineWidth = main ? 5.6 : 4.6; g.stroke(); }
    trace(def.roads[name]); g.setLineDash([]); g.strokeStyle = 'rgba(234,217,174,.6)'; g.lineWidth = main ? 3.4 : 2.8; g.stroke();
    g.setLineDash(main ? [6, 3] : [4, 3]); g.strokeStyle = 'rgba(58,34,12,.84)'; g.lineWidth = main ? 1.5 : 1.1; g.stroke();
  }
  g.setLineDash([]);

  // what stands on the land
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;
  if (extra && extra.ink) extra.ink(g, X, k);
  for (const m of mapOf(def.id).marks) {
    const sign = SIGN[m.kind]; if (!sign) continue;
    /* a wayshrine is on the map once it is found, and not before: the map's page draws those itself, over the sheet (ui/panels.js; Session 3518) */
    if (m.kind === 'shrine' && !m.name && G.rest && G.rest.pointAt(def.id, m.x, m.z)) continue;
    /* a little paper under a sign, so that it stands clear of the wood */
    if (m.kind !== 'bridge') { g.fillStyle = 'rgba(232,214,170,.55)'; g.beginPath(); g.arc(X(m.x), X(m.z), 7.5, 0, 6.2832); g.fill(); }
    g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;
    sign(g, X(m.x), X(m.z), m, X);
  }
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;

  // the burnt edge and the border
  const burn = g.createRadialGradient(n / 2, n / 2, n * 0.36, n / 2, n / 2, n * 0.74);
  burn.addColorStop(0, 'rgba(120,72,24,0)'); burn.addColorStop(1, 'rgba(120,72,24,.34)');
  g.fillStyle = burn; g.fillRect(0, 0, n, n);
  g.strokeStyle = 'rgba(46,28,12,.85)'; g.lineWidth = 1.4; g.strokeRect(6.5, 6.5, n - 13, n - 13); g.lineWidth = 0.6; g.strokeRect(10.5, 10.5, n - 21, n - 21);

  // the rose (the vale's is set on its sea)
  const cx = n - 72, cy = n - 86, R = 34;
  const point = (ang, len, wid, dark) => {
    g.save(); g.translate(cx, cy); g.rotate(ang);
    g.beginPath(); g.moveTo(0, -len); g.lineTo(wid, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = dark; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(0, -len); g.lineTo(-wid, 0); g.lineTo(0, 0); g.closePath(); g.fillStyle = PAPER; g.fill(); g.stroke();
    g.restore();
  };
  g.fillStyle = 'rgba(232,214,170,.42)'; g.beginPath(); g.arc(cx, cy, R * 0.86, 0, 6.2832); g.fill();
  g.strokeStyle = 'rgba(46,28,12,.75)'; g.lineWidth = 0.7;
  g.beginPath(); g.arc(cx, cy, R * 0.74, 0, 6.2832); g.stroke(); g.beginPath(); g.arc(cx, cy, R * 0.8, 0, 6.2832); g.stroke();
  for (let q = 0; q < 4; q++) point(Math.PI / 4 + q * Math.PI / 2, R * 0.54, R * 0.1, 'rgba(90,65,40,.85)');
  for (let q = 3; q >= 0; q--) point(q * Math.PI / 2, R * (q ? 0.84 : 1.04), R * 0.14, q ? INK : 'rgba(122,31,16,.95)');
  g.fillStyle = 'rgba(122,31,16,.95)'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = "15px 'IM Fell English SC', Georgia, serif"; g.fillText('N', cx, cy - R * 1.14);

  // the scale: 200 paces
  const bx = 26, by = n - 30, seg = 50 / k;
  g.fillStyle = 'rgba(232,214,170,.72)'; g.fillRect(bx - 8, by - 20, seg * 4 + 16, 32);
  g.strokeStyle = INK; g.lineWidth = 0.8; g.strokeRect(bx + 0.5, by + 0.5, seg * 4, 3.4);
  g.fillStyle = INK; g.fillRect(bx, by, seg, 3.4); g.fillRect(bx + seg * 2, by, seg, 3.4);
  g.font = "italic 12px 'IM Fell English', Georgia, serif"; g.fillText('200 paces', bx + seg * 2, by - 6);
}

/* a region's sheet, drawn the first time it is asked for and kept. `extras[id]` is what only that region's map has */
const SHEETS = {};
export const inked = (id) => !!SHEETS[id];
export function inkOf(id, extras = {}) {
  if (SHEETS[id]) return SHEETS[id];
  const def = REGIONS[id]; if (!def) return null;
  const cv = document.createElement('canvas'); cv.width = cv.height = MAPN;
  const t0 = performance.now(), away = id !== G.region;
  /* (what is written into a grid after its region is loaded goes back as it was: the hares' grazing, in maskB's fourth
     channel, render/life.js) */
  const kept = away && Land.maskB ? Land.maskB.slice() : null;
  if (away) Land.use(def);
  try { inkRegion(cv, def, extras[id]); } finally { if (away) { Land.use(REGIONS[G.region]); if (kept) Land.maskB.set(kept); } }
  G.mapInkMs = performance.now() - t0;
  return (SHEETS[id] = cv);
}
/* for a check: every sheet thrown away, so that the next one asked for is drawn again */
export function forget() { for (const k in SHEETS) delete SHEETS[k]; }
