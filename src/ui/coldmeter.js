// The cold as it is seen on the screen (Session 3988; game/coldland.js says what): a small hearth flame under the bars that sinks and pales as you cool, with one word
// beside it and a mark for which way it goes; the part of the health bar that is held away, white with frost; frost creeping in from the edges of the picture; and in
// the sea, one line across the middle of the screen that cannot be missed. It is there only while it has something to say.
import { G } from '../game/ctx.js';
import { rng } from '../core/util.js';

const FLAME = 'M12 1C13 6 19 9 19 16.5C19 21.5 16 25 12 25C8 25 5 21.5 5 16.5C5 13 7 11 8 8C9 10 9.5 11 10.5 11.5C11 8 10.5 4.5 12 1Z';
const WORD = ['Warming', 'Cold', 'Shivering', 'Freezing'];
let el = null, fill, word, way, ice, sea, bar, edge = null, edgeK = 0, last = '';
const make = (cls, at, html) => { const d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; at.appendChild(d); return d; };
function build() {
  const v = document.querySelector('.vitals'), h = G.hud && G.hud.root; if (!v || !h) return false;
  el = make('coldm', v, `<svg viewBox="0 0 24 26"><path class="out" d="${FLAME}"/></svg><svg class="in" viewBox="0 0 24 26"><path d="${FLAME}"/><path class="core" d="M12 12C13 15 15.5 16 15.5 19C15.5 21.5 14 23 12 23C10 23 8.5 21.5 8.5 19C8.5 16.5 11 15 12 12Z"/></svg><span></span><i></i>`);
  fill = el.querySelector('.in'); word = el.querySelector('span'); way = el.querySelector('i');
  ice = document.createElement('i'); ice.className = 'iced'; G.hud.bars.hp.b.appendChild(ice);
  sea = make('coldsea', h, '<b>This water is killing you</b><u><i></i></u><small>Get out of it, and to a fire</small>'); bar = sea.querySelector('u i');
  return true;
}
/* o: show; k how much of the flame is left; the step; way: 1 it sinks, -1 it comes back, 0 neither; sea: what is left of your time in it, 0 to 1, or -1; held: the part of the bar held away */
export function flame(o) {
  if (!el && (!o.show || !build())) return;
  const s = [o.show ? 1 : 0, Math.round(o.k * 60), o.step, o.way, o.sea < 0 ? -1 : Math.round(o.sea * 100), Math.round(o.held * 200)].join(); if (s === last) return; last = s;
  el.className = 'coldm s' + o.step + (o.show ? ' on' : '') + (o.way > 0 ? ' down' : o.way < 0 ? ' up' : '');
  fill.style.clipPath = `inset(${(6 + 84 * (1 - o.k)).toFixed(1)}% 0 0 0)`; word.textContent = o.way < 0 ? WORD[0] : WORD[Math.max(1, o.step)];
  ice.style.width = (o.held * 100).toFixed(1) + '%'; sea.classList.toggle('on', o.sea >= 0); if (o.sea >= 0) { bar.style.width = (o.sea * 100).toFixed(1) + '%'; sea.classList.toggle('low', o.sea < 0.45); }
}
/* the frost at the picture's edge: feathers of ice grown in from the rim, drawn once, and let show by how cold you are */
export function frostEdge(k, dt) {
  if (!edge && k < 0.02) return; edgeK += (k - edgeK) * Math.min(1, dt * 1.6);
  if (!edge) { edge = document.createElement('canvas'); edge.className = 'coldedge'; edge.width = 960; edge.height = 540; grow(edge); (G.hud && G.hud.root ? G.hud.root.parentNode : document.body).insertBefore(edge, G.hud ? G.hud.root : null); }
  const a = edgeK < 0.01 ? 0 : Math.min(1, edgeK * 1.15), z = 1.32 - 0.32 * edgeK, t = a.toFixed(2) + z.toFixed(3); if (edge.dataset.t === t) return; edge.dataset.t = t; edge.style.opacity = a.toFixed(2); edge.style.transform = `scale(${z.toFixed(3)})`; edge.style.display = a ? '' : 'none';
}
function grow(c) {
  const x = c.getContext('2d'), W = c.width, H = c.height, R = rng('cold:edge'); x.lineCap = 'round';
  /* the hoar itself: a grain that is thick at the rim and thins out unevenly */
  const im = x.createImageData(W, H), d = im.data, N = 40, L = Array.from({ length: N * N }, () => R.range(0, 1)), at = (u, v) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m, n) => L[(m % N) + (n % N) * N]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const e = Math.min(i, W - i) / W * 1.5, f = Math.min(j, H - j) / H, m = Math.min(e, f) - 0.05 * Math.max(0, 1 - Math.hypot(e, f) * 3), n = at(i / 34, j / 34) * 0.6 + at(i / 9, j / 9) * 0.28 + at(i / 2.6, j / 2.6) * 0.12, k = Math.max(0, Math.min(1, (0.05 + 0.2 * n - m) / 0.16)), o = (j * W + i) * 4; d[o] = 226; d[o + 1] = 238; d[o + 2] = 248; d[o + 3] = 255 * k * k * (0.5 + 0.4 * at(i / 3, j / 3)); }
  x.putImageData(im, 0, 0);
  /* and needles out of it, fine, each with its own short hairs, close together */
  const needle = (px, py, a, len, w) => { let X = px, Y = py; const n = 14, step = len / n; for (let i = 0; i < n; i++) { const k = 1 - i / n, u = X + Math.cos(a) * step, v = Y + Math.sin(a) * step; x.lineWidth = w * (0.35 + 0.65 * k); x.strokeStyle = `rgba(240,248,255,${(0.1 + 0.32 * k).toFixed(2)})`; x.beginPath(); x.moveTo(X, Y); x.lineTo(u, v); for (const s of [-1, 1]) { const l = len * 0.13 * k * R.range(0.5, 1), b = a + s * 1.02; x.moveTo(X, Y); x.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); } x.stroke(); X = u; Y = v; a += R.range(-0.05, 0.05); } };
  for (let i = 0; i < 260; i++) { const t = R.range(0, 2 * (W + H)), [px, py] = t < W ? [t, 0] : t < 2 * W ? [t - W, H] : t < 2 * W + H ? [0, t - 2 * W] : [W, t - 2 * W - H], q = Math.min(1, Math.hypot((px - W / 2) / W, (py - H / 2) / H) * 1.5); needle(px, py, Math.atan2(H / 2 - py, W / 2 - px) + R.range(-0.9, 0.9), (30 + 105 * R.range(0, 1) ** 2) * q, 1.3); }
}
