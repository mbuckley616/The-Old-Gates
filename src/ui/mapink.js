/* A region's map in ink and wash (Session 3492). The vale's map was drawn by a list of the vale's own things; this is
   the same hand working from a region's definition, so that a new region has a map for nothing: its land (heightAt),
   its wood (forestAt, and `close` where the wood is old and close), its water (the sea at 0 and, with a definition's
   `water`, a river at its own level), its `river`, its `brook`, its `roads`, and whatever its builders marked on it
   (world/mapmarks.js). What only one region has is handed in as `extra.ink` (the vale's houses and sites, ui/atlas.js).
   A map is drawn from the land that is loaded. Whoever wants the sheet of another region puts that one's land in place
   for the length of each step (`Land.look`; `asLand`, ui/atlas.js), and nothing that is drawn from the land is made again. */
import { G } from '../game/ctx.js';
import * as Land from '../world/land.js';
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

/* the signs: each drawn at (x, y) in ink, a few strokes across. `k`: strokes to the metre */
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
  bridge(g, x, y, m, k) {
    const to = m.to || [m.x, m.z], x2 = (to[0] - m.x) * k, y2 = (to[1] - m.z) * k, l = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / l * 2, ny = (x2 - x) / l * 2;
    g.strokeStyle = PAPER; g.lineWidth = 4.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + nx, y + ny); g.lineTo(x2 + nx, y2 + ny); g.moveTo(x - nx, y - ny); g.lineTo(x2 - nx, y2 - ny); g.stroke(); g.lineWidth = 1;
  },
  way(g, x, y, m) { g.save(); g.translate(x, y); g.rotate(-(m.yaw || 0)); g.beginPath(); g.moveTo(0, -6); g.lineTo(3.6, 0); g.lineTo(1.2, 0); g.lineTo(1.2, 5); g.lineTo(-1.2, 5); g.lineTo(-1.2, 0); g.lineTo(-3.6, 0); g.closePath(); g.fill(); g.restore(); },
};
export const signed = (m) => !LETTERED[m.kind];

/* A region in ink and wash: a wash for the ground laid pixel by pixel, then the pen over it. In steps, each a few milliseconds: whoever draws a
   region that is not the loaded one takes each step with its land in place (`Land.look`; ui/atlas.js).
   `view` is a piece of a sheet of any fineness (Session 3976): `n`, how many pixels the whole region would be from side to side; `x`, `y`, `w`, the square of
   those that is drawn; `pen`, how many pixels one stroke's width of the hand is. The sheet of MAPN pixels at pen 1 is the one every number here was set by.
   A finer sheet is not that one enlarged: it is drawn by the same pen at a larger scale, so its lines are as thin and its strokes as close, and there is more on it. */
export function* penRegion(cv, def, extra, view) {
  const n = view.n, w = view.w, x0 = view.x || 0, y0 = view.y || 0, pen = view.pen || 1, k = SIZE / n, q = n / MAPN, g = cv.getContext('2d'), heightAt = Land.heightAt, forestAt = Land.forestAt, maskAt = Land.maskAt;
  const high = def.high || 0, wet = def.water, close = def.close, e = Math.max(1, Math.round(pen), Math.ceil(2.2 / k)), rim = Math.max(1, Math.round(pen));
  const H = new Float32Array(w * w);
  for (let j = 0, o = 0; j < w; j++) { for (let i = 0; i < w; i++, o++) H[o] = heightAt((x0 + i + 0.5) * k - HALF, (y0 + j + 0.5) * k - HALF); if (j % 16 === 15) yield; }
  /* where the water's top is: the sea's, 0, or a river's that lies at a height (a definition's `water`) */
  let W = null;
  if (wet) { W = new Float32Array(w * w); for (let j = 0, o = 0; j < w; j++) { for (let i = 0; i < w; i++, o++) W[o] = Math.max(0, wet((x0 + i + 0.5) * k - HALF, (y0 + j + 0.5) * k - HALF)); if (j % 8 === 7) yield; } }
  const wAt = W ? (o) => W[o] : () => 0;
  /* the woods, on a net as much finer as the sheet is; of it, the cells in view and a few round them */
  const fn = 160 * Math.max(1, Math.round(q / pen)), fk = SIZE / fn, fc = n / fn, c0 = Math.max(0, Math.floor(x0 / fc) - 4), c1 = Math.min(fn, Math.ceil((x0 + w) / fc) + 4), r0 = Math.max(0, Math.floor(y0 / fc) - 4), r1 = Math.min(fn, Math.ceil((y0 + w) / fc) + 4), fw = c1 - c0;
  const F = new Float32Array(fw * (r1 - r0)), C = close ? new Float32Array(F.length) : null, cell = (i, j) => (j - r0) * fw + i - c0;
  for (let j = r0, o = 0; j < r1; j++) { for (let i = c0; i < c1; i++, o++) { const x = (i + 0.5) * fk - HALF, z = (j + 0.5) * fk - HALF; F[o] = forestAt(x, z); if (C) C[o] = F[o] > 0.3 ? sat(close(x, z)) : 0; } if (j % 4 === 3) yield; }
  const lerpF = (A, i, j) => {
    const fx = Math.min(fn - 1.001, Math.max(0, (x0 + i + 0.5) / fc - 0.5)), fy = Math.min(fn - 1.001, Math.max(0, (y0 + j + 0.5) / fc - 0.5));
    const a = Math.floor(fx), c = Math.floor(fy), u = fx - a, v = fy - c, t = cell(a, c);
    return (A[t] * (1 - u) + A[t + 1] * u) * (1 - v) + (A[t + fw] * (1 - u) + A[t + fw + 1] * u) * v;
  };
  const fAt = (i, j) => lerpF(F, i, j);

  // the wash
  const img = g.createImageData(w, w), px = img.data;
  let masks = true;
  for (let j = 0, o = 0; j < w; j++) { const J = Math.floor((y0 + j) / pen); for (let i = 0; i < w; i++, o++) {
    const li = Math.max(0, i - e), ri = Math.min(w - 1, i + e), uj = Math.max(0, j - e), dj = Math.min(w - 1, j + e), hh = H[o], hl = H[j * w + li], hr = H[j * w + ri], hu = H[uj * w + i], hd = H[dj * w + i], lv = wAt(o);
    let r, gr, b;
    if (hh < lv) {
      const dp = sat((lv - hh) / (lv > 0 ? 2.2 : 9)), ol = j * w + Math.max(0, i - rim), or = j * w + Math.min(w - 1, i + rim), ou = Math.max(0, j - rim) * w + i, od = Math.min(w - 1, j + rim) * w + i, I = Math.floor((x0 + i) / pen);
      r = 168 - 48 * dp; gr = 182 - 38 * dp; b = 176 - 22 * dp;
      if (H[ol] >= wAt(ol) || H[or] >= wAt(or) || H[ou] >= wAt(ou) || H[od] >= wAt(od)) { r += (58 - r) * 0.78; gr += (78 - gr) * 0.78; b += (90 - b) * 0.78; }
      else if (J % 6 === 0 && dp > 0.1 && dp < 0.8 && hsh(I >> 3, J) > 0.42) { r += (70 - r) * 0.2; gr += (92 - gr) * 0.2; b += (106 - b) * 0.2; }
    } else {
      const he = hh - high;
      const sx = (hr - hl) / (2 * e * k), sz = (hd - hu) / (2 * e * k), sl = Math.hypot(sx, sz), lit = (sx + sz) * 0.5, up = sat(he / 150);
      let t = (1 - sat(he / 40)) * 0.16;
      r = 224; gr = 204; b = 156;
      r += (198 - r) * t; gr += (190 - gr) * t; b += (132 - b) * t;
      t = up * 0.8; r += (243 - r) * t; gr += (231 - gr) * t; b += (200 - b) * t;
      const f = fAt(i, j);
      if (f > 0.25) { t = sat((f - 0.25) * 1.6) * 0.42; r += (146 - r) * t; gr += (146 - gr) * t; b += (92 - b) * t; }
      /* the close wood, darker and greener than the open */
      if (C) { const c = lerpF(C, i, j); if (c > 0.02) { t = c * 0.5; r += (104 - r) * t; gr += (118 - gr) * t; b += (70 - b) * t; } }
      if (masks) {
        try {
          const x = (x0 + i + 0.5) * k - HALF, z = (y0 + j + 0.5) * k - HALF, crop = maskAt(x, z, 2), trod = maskAt(x, z, 1);
          if (crop > 0.05) { t = crop * 0.75; r += (236 - r) * t; gr += (206 - gr) * t; b += (112 - b) * t; }
          if (trod > 0.05) { t = trod * 0.3; r += (204 - r) * t; gr += (186 - gr) * t; b += (150 - b) * t; }
        } catch (err) { masks = false; }
      }
      // light falls from the north-west; steep ground is inked darker whichever way it faces
      t = Math.min(0.5, (lit < 0 ? Math.min(0.36, -lit * 0.9) : 0) + Math.min(0.26, sl * 0.14));
      r += (92 - r) * t; gr += (60 - gr) * t; b += (28 - b) * t;
      if (lit > 0) { t = Math.min(0.14, lit * 0.35); r += (250 - r) * t; gr += (240 - gr) * t; b += (214 - b) * t; }
    }
    const u = (x0 + i) / pen, v = (y0 + j) / pen, m = (0.93 + 0.1 * (vnz(u / 64, v / 64) * 0.6 + vnz(u / 19 + 40, v / 19) * 0.4)) * (0.975 + 0.05 * hsh(x0 + i, y0 + j)), d = o * 4;
    px[d] = r * m; px[d + 1] = gr * m; px[d + 2] = b * m; px[d + 3] = 255;
  } if (j % 8 === 7) yield; }
  g.putImageData(img, 0, 0); yield;

  const X = (x) => (x + HALF) / k - x0, Y = (z) => (z + HALF) / k - y0;
  const trace = (pts) => { g.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) g.lineTo(X(pts[i].x), Y(pts[i].z)); else g.moveTo(X(pts[i].x), Y(pts[i].z)); } };
  g.lineCap = 'round'; g.lineJoin = 'round';

  // hachures: short strokes running downhill, heavier where the ground is steeper. They stand where the whole sheet has them, whatever piece of it is drawn
  const hach = [[], [], []], step = 5 * pen, I0 = Math.max(0, Math.ceil((x0 - 4 * pen) / step) - 1), J0 = Math.max(0, Math.ceil((y0 - 4 * pen) / step) - 1), I1 = Math.min((n - 4 * pen) / step, (x0 + w) / step + 1), J1 = Math.min((n - 4 * pen) / step, (y0 + w) / step + 1);
  for (let b = J0; 4 * pen + b * step < n - 4 * pen && b < J1; b++) for (let a = I0; 4 * pen + a * step < n - 4 * pen && a < I1; a++) {
    const i = 4 + a * 5, j = 4 + b * 5, x = Math.round((i + Math.round((hsh(i, j) - 0.5) * 4)) * pen) - x0, y = Math.round((j + Math.round((hsh(j, i + 7) - 0.5) * 4)) * pen) - y0, o = y * w + x;
    if (x < e || y < e || x >= w - e || y >= w - e || H[o] - wAt(o) < 0.3) continue;
    const sx = (H[o + e] - H[o - e]) / (2 * e * k), sz = (H[o + e * w] - H[o - e * w]) / (2 * e * k), sl = Math.hypot(sx, sz);
    if (sl < 0.22) continue;
    const len = Math.min(6.5, 1.5 + sl * 4) * pen;
    hach[sl > 0.9 ? 2 : sl > 0.45 ? 1 : 0].push(x, y, x - sx / sl * len, y - sz / sl * len);
  }
  hach.forEach((a, t) => {
    g.strokeStyle = 'rgba(64,40,16,' + [0.17, 0.3, 0.42][t] + ')'; g.lineWidth = [0.7, 0.8, 0.95][t] * pen;
    g.beginPath(); for (let i = 0; i < a.length; i += 4) { g.moveTo(a[i], a[i + 1]); g.lineTo(a[i + 2], a[i + 3]); } g.stroke();
  }); yield;

  // the woods: a stipple, and here and there the crown of a tree
  const isClose = (i, j) => C && C[cell(i, j)] > 0.5, dot = 1.3 * pen, crown = 2.3 * pen;
  g.fillStyle = 'rgba(62,74,34,.5)';
  for (let j = r0; j < r1; j++) for (let i = c0; i < c1; i++) {
    const f = F[cell(i, j)];
    if (f > 0.4 && hsh(i + 91, j + 17) < (f - 0.25) * 1.25) g.fillRect((i + hsh(i, j + 33)) * fc - x0, (j + hsh(i + 5, j)) * fc - y0, dot, dot);
  }
  yield; g.strokeStyle = 'rgba(56,60,28,.6)'; g.lineWidth = 0.8 * pen; g.beginPath();
  for (let j = 1 + 3 * Math.max(0, Math.ceil((r0 - 1) / 3)); j < r1; j += 3) for (let i = 1 + 3 * Math.max(0, Math.ceil((c0 - 1) / 3)); i < c1; i += 3) {
    if (F[cell(i, j)] < 0.55 || hsh(i, j + 3) < 0.25 || isClose(i, j)) continue;
    const x = (i + hsh(i + 2, j) * 2) * fc - x0, y = (j + hsh(i, j + 9) * 2) * fc - y0;
    g.moveTo(x - crown, y); g.arc(x, y, crown, Math.PI, 0); g.moveTo(x, y); g.lineTo(x, y + 2.2 * pen);
  }
  g.stroke(); yield;
  /* and the close wood: tall dark trees standing shoulder to shoulder */
  if (C) {
    g.fillStyle = 'rgba(44,58,26,.78)'; g.beginPath();
    for (let j = r0 + (r0 & 1); j < r1; j += 2) for (let i = c0 + ((c0 ^ (j >> 1)) & 1); i < c1; i += 2) {
      if (!isClose(i, j) || F[cell(i, j)] < 0.45 || hsh(i + 13, j + 5) < 0.14) continue;
      const x = (i + 0.2 + hsh(i + 2, j) * 1.5) * fc - x0, y = (j + 0.4 + hsh(i, j + 9) * 1.5) * fc - y0, s = (2.1 + hsh(i + 7, j + 3) * 1.1) * pen;
      g.moveTo(x, y - s * 1.7); g.lineTo(x + s, y + s * 0.6); g.lineTo(x - s, y + s * 0.6); g.closePath();
    }
    g.fill(); yield;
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
    trace(r); g.strokeStyle = 'rgba(126,150,158,.5)'; g.lineWidth = 3.2 * pen; g.stroke();
    g.strokeStyle = 'rgba(48,70,84,.6)'; g.lineWidth = 0.9 * pen; g.stroke();
  }
  for (const r of runs(def.brook)) { trace(r); g.strokeStyle = 'rgba(126,150,158,.6)'; g.lineWidth = 2 * pen; g.stroke(); g.strokeStyle = 'rgba(48,70,84,.62)'; g.lineWidth = 0.7 * pen; g.stroke(); }
  for (const name in def.roads) {
    const main = name === 'main';
    /* (through close wood a road is given more paper under it, or its dashes are lost among the trees) */
    if (C) { trace(def.roads[name]); g.setLineDash([]); g.strokeStyle = 'rgba(234,217,174,.7)'; g.lineWidth = (main ? 5.6 : 4.6) * pen; g.stroke(); }
    trace(def.roads[name]); g.setLineDash([]); g.strokeStyle = 'rgba(234,217,174,.6)'; g.lineWidth = (main ? 3.4 : 2.8) * pen; g.stroke();
    g.setLineDash(main ? [6 * pen, 3 * pen] : [4 * pen, 3 * pen]); g.strokeStyle = 'rgba(58,34,12,.84)'; g.lineWidth = (main ? 1.5 : 1.1) * pen; g.stroke();
  }
  g.setLineDash([]); yield;

  // what stands on the land. `at` stands the pen at a place, in strokes and not in pixels
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;
  const at = (x, z, fn2) => { g.save(); g.translate(X(x), Y(z)); g.scale(pen, pen); fn2(); g.restore(); };
  if (extra && extra.ink) extra.ink(g, at, 1 / (k * pen));
  for (const m of mapOf(def.id).marks) {
    const sign = SIGN[m.kind]; if (!sign) continue;
    /* a wayshrine is on the map once it is found, and not before: the map's page draws those itself, over the sheet (ui/atlas.js; Session 3518) */
    if (m.kind === 'shrine' && !m.name && G.rest && G.rest.pointAt(def.id, m.x, m.z)) continue;
    at(m.x, m.z, () => {
      /* a little paper under a sign, so that it stands clear of the wood */
      if (m.kind !== 'bridge') { g.fillStyle = 'rgba(232,214,170,.55)'; g.beginPath(); g.arc(0, 0, 7.5, 0, 6.2832); g.fill(); }
      g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;
      sign(g, 0, 0, m, 1 / (k * pen));
    });
  }
  g.fillStyle = INK; g.strokeStyle = INK; g.lineWidth = 1;

  /* what belongs to the paper and not to the land: it is as large as the paper is */
  g.save(); g.translate(-x0, -y0); g.scale(q, q); { const n = MAPN;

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
  const bx = 26, by = n - 30, seg = 50 * MAPN / SIZE;
  g.fillStyle = 'rgba(232,214,170,.72)'; g.fillRect(bx - 8, by - 20, seg * 4 + 16, 32);
  g.strokeStyle = INK; g.lineWidth = 0.8; g.strokeRect(bx + 0.5, by + 0.5, seg * 4, 3.4);
  g.fillStyle = INK; g.fillRect(bx, by, seg, 3.4); g.fillRect(bx + seg * 2, by, seg, 3.4);
  g.font = "italic 12px 'IM Fell English', Georgia, serif"; g.fillText('200 paces', bx + seg * 2, by - 6);
  } g.restore();
}
/* the whole of a loaded region's sheet, at once */
export function inkRegion(cv, def, extra) { for (const _ of penRegion(cv, def, extra, { n: MAPN, w: MAPN })); }
