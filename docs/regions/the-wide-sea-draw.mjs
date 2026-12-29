// The chart of docs/regions/the-wide-sea.md (Session 4097): the game's own chart of the sea with what is proposed written over it. Paper, not the game: nothing in src/ knows of it.
//   node docs/regions/the-wide-sea-draw.mjs [out.jpg]
import fs from 'node:fs';
import { open } from '../../tests/lib/kit.mjs';
/* metres, as src/world/seachart.js has them. A water: its middle, how far it reaches each way, its lean, its colour, its name and where that is written */
export const WATERS = [
  { x: 7350, z: -7500, rx: 2350, rz: 1750, lean: -0.15, ink: '52,150,120', name: 'The Green Shoals', at: [7300, -5450] },
  { x: 1850, z: -8900, rx: 2150, rz: 1950, lean: 0, ink: '24,62,120', name: 'The Long Blue', at: [1950, -7400] },
  { x: -7100, z: -7600, rx: 2500, rz: 2150, lean: 0.2, ink: '58,52,74', name: 'The Drum', at: [-7100, -5350] },
  { x: -2700, z: -7300, rx: 1500, rz: 1350, lean: 0.3, ink: '236,238,234', name: 'The Hush', at: [-2800, -5750] },
  { x: 100, z: -16100, rx: 3300, rz: 1350, lean: 0.1, ink: '226,242,250', name: 'The Floes', at: [900, -17250] },
];
/* its number on the page, where it is, and whether it goes about */
export const PLACES = [
  [1, 6250, -6700], [2, 8300, -8000], [3, 6000, -8300], [4, 2700, -9300, 1], [5, 2300, -14100], [6, 4750, -6000], [7, -7300, -7900], [8, -3300, -7300], [9, 1300, -15900], [10, -900, -10300, 1], [11, -6900, -11600],
];
if (process.argv[1].endsWith('the-wide-sea-draw.mjs')) {
  const g = await open({ width: 800, height: 600 }), { page, url } = g;
  try {
    await page.goto(url + '?jump=sea-chart-places'); await page.waitForFunction(() => window.G && G.step && G.started && G.seachart, null, { timeout: 120000 });
    const u = await page.evaluate(({ WATERS, PLACES }) => {
      G.manual = true; G.noDraw = true; const n = 1500, q = 1.5, C = G.seachart.CHART, k = C.span / n, cv = document.createElement('canvas'); cv.width = cv.height = n; while (G.seachart.paper.grade < 2) for (const _ of G.seachart.paper.make());
      for (const _ of G.seachart.paper.draw(cv, { n, w: n, x: 0, y: 0, pen: q })); const c = cv.getContext('2d'), X = (x) => (x - (C.x - C.span / 2)) / k, Z = (z) => (z - (C.z - C.span / 2)) / k, land = (x, z) => G.seachart.paper.height(x, z) > 0;
      const over = document.createElement('canvas'); over.width = over.height = n; const o = over.getContext('2d');
      for (const w of WATERS) { o.save(); o.translate(X(w.x), Z(w.z)); o.rotate(w.lean); o.scale(1, w.rz / w.rx); const r = w.rx / k, f = o.createRadialGradient(0, 0, r * 0.25, 0, 0, r); f.addColorStop(0, `rgba(${w.ink},.5)`); f.addColorStop(0.7, `rgba(${w.ink},.36)`); f.addColorStop(1, `rgba(${w.ink},0)`); o.fillStyle = f; o.beginPath(); o.arc(0, 0, r, 0, 7); o.fill(); o.restore(); }
      const im = o.getImageData(0, 0, n, n); for (let j = 0; j < n; j += 3) for (let i = 0; i < n; i += 3) if (land(C.x - C.span / 2 + (i + 1.5) * k, C.z - C.span / 2 + (j + 1.5) * k)) for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) im.data[((j + b) * n + i + a) * 4 + 3] = 0; o.putImageData(im, 0, 0); c.drawImage(over, 0, 0);
      const say = (t, x, y, size, it, col) => { c.font = (it ? 'italic ' : '') + size + "px '" + (it ? 'IM Fell English' : 'IM Fell English SC') + "', Georgia, serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.22; c.strokeStyle = 'rgba(236,220,180,.8)'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
      for (const w of WATERS) say(w.name, X(w.at[0]), Z(w.at[1]), 44, true, '#24384a');
      for (const [i, x, z, goes] of PLACES) { if (goes) { c.setLineDash([9, 9]); c.lineWidth = 4; c.strokeStyle = '#7a1f10'; c.beginPath(); c.arc(X(x), Z(z), 40, 0, 7); c.stroke(); c.setLineDash([]); } c.beginPath(); c.arc(X(x), Z(z), 23, 0, 7); c.fillStyle = '#7a1f10'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgb(240,226,188)'; c.stroke(); c.font = "30px 'IM Fell English SC', Georgia, serif"; c.fillStyle = 'rgb(246,234,200)'; c.fillText(i, X(x), Z(z) + 1); }
      return cv.toDataURL('image/jpeg', 0.86);
    }, { WATERS, PLACES }); fs.writeFileSync(process.argv[2] || new URL('the-wide-sea.jpg', import.meta.url), Buffer.from(u.split(',')[1], 'base64'));
  } finally { await g.close(); }
}
