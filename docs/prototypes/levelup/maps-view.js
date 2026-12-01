// The three map scales on the approved Map page (concept artist, 1 Dec 2026; OG-136's panel 2; the page is docs/prototypes/ui §7, the
// parchment of 27 Sep, Michael's A on the interface). ?level=a|b|c &scale=world|region|local. The kit is maps.js.
// Serve docs/prototypes/ (the kit's CSS, icons and fonts are read from ../hud and ../ui).
import { Q, STATS } from './common.js';
import { makeIsland, drawWorldA, drawRegionA, drawLocalA, drawWorldB, drawRegionB, drawLocalB, paintWorld, overlayWorldC, BLD, PINK } from './maps.js';

const DEFS = window.HUD_DEFS || await fetch('../hud/defs.html').then(r => r.text());
document.body.insertAdjacentHTML('afterbegin', DEFS);
const ico = id => `<svg class="ico"><use href="#${id}"/></svg>`;
await document.fonts.ready; await Promise.all(["'IM Fell English'", "'IM Fell English SC'", "'EB Garamond'", "italic 12px 'IM Fell English'"].map(f => document.fonts.load((f.startsWith('italic') ? f : '16px ' + f)).catch(() => 0)));
const I = makeIsland(); window.__I = I;
document.body.insertAdjacentHTML('beforeend', `<div id="bg"></div><div id="layer"><section class="screen menu" style="background:none;margin:0">
  <div class="tabs"><div class="tab">${ico('i-pack')}Inventory</div><div class="tab">${ico('i-star')}Magic</div><div class="tab">${ico('i-scales')}Attributes</div><div class="tab">${ico('i-quill')}Quests</div><div class="tab">${ico('i-person')}Character</div><div class="tab on">${ico('i-map')}Map</div></div>
  <div class="parch sheet"><div class="seal close">✕</div>
    <div style="display:grid;grid-template-columns:1fr 250px;gap:24px;height:520px">
      <div id="box" class="mapbox"><canvas id="gl"></canvas><canvas id="mc"></canvas><div class="hint" id="hint"></div></div>
      <div id="side" style="display:flex;flex-direction:column"></div>
    </div>
    <div class="vitals num"><div class="vital"><b style="color:var(--hp)">Health</b><div class="ibar"><i style="width:72%;background:var(--hp)"></i></div><span>94 / 130</span></div>
      <div class="vital"><b style="color:var(--mp)">Mana</b><div class="ibar"><i style="width:100%;background:var(--mp)"></i></div><span>100 / 100</span></div>
      <div class="vital"><b style="color:var(--st)">Stamina</b><div class="ibar"><i style="width:100%;background:var(--st)"></i></div><span>115 / 115</span></div></div>
  </div></section></div>`);
const layer = document.getElementById('layer'), fit = () => { layer.style.zoom = innerWidth / 1280; }; fit(); addEventListener('resize', fit);
const box = document.getElementById('box'), mc = document.getElementById('mc'), gl = document.getElementById('gl'), side = document.getElementById('side'), hint = document.getElementById('hint');
const SC = { world: 'World', region: 'Region', local: 'Local' };
const SEALS = { go: '#a8281c', report: '#c8962a', way: '#2c5aa6' };
function sidePanel(level, scale) {
  const tabs = level === 'a' ? `<div class="school" style="margin-top:0">MAP · <span class="faint">LOCAL</span></div>`
    : `<div class="scales">${Object.entries(SC).map(([k, v]) => `<span class="${k === scale ? 'on' : ''}">${v}</span>`).join('')}</div>`;
  const head = { world: ['The Gatelands', 'The home island · eight towns, four found'], region: ['The Abhainn Vale', 'A province · 2.4 km across'], local: ['Dunmore', 'A market town · 52 roofs'] }[scale];
  const work = I.marks.map(m => `<div class="work"><i style="background:${SEALS[m.kind]}">${m.kind === 'report' ? '✓' : m.n}</i><span>${m.label}<small>${m.job}</small></span></div>`).join('');
  const legend = scale === 'local' && level !== 'a' ? `<div class="h2" style="margin:10px 0 4px">THE PLAN</div><div class="legend">${['inn', 'potion', 'weapon', 'misc', 'barber', 'church', 'guild_f'].map(t => `<span><i style="background:${PINK[t]}"></i>${BLD[t].label}</span>`).join('')}</div>`
    : scale === 'region' && level !== 'a' ? `<div class="h2" style="margin:10px 0 4px">THE KEY</div><div class="legend key">${[['<path d="M1 5h26M1 9h26" stroke="#2e1c0c" stroke-width="1.3"/>', 'Highway'], ['<path d="M1 7h26" stroke="#5a3c1e" stroke-width="1.2" stroke-dasharray="4 3"/>', 'Track'], ['<path d="M1 4h26M1 10h26" stroke="#2e1c0c"/><rect x="1" y="4.5" width="26" height="5" fill="#a9bcb8"/>', 'River'], ['<path d="M10 10a4 4 0 1 1 8 0M14 10v3" stroke="#2e401e" fill="none"/>', 'Wood'], ['<circle cx="14" cy="7" r="5" stroke="#7a1f10" fill="none" stroke-width="1.3"/><circle cx="14" cy="7" r="2.7" stroke="#7a1f10" fill="none" stroke-width="1.3"/>', 'A gate'], ['<g fill="#7a1f10">' + [0,1,2,3,4,5,6].map(i => `<circle cx="${14 + Math.cos(i * .9) * 4.5}" cy="${7 + Math.sin(i * .9) * 4.5}" r="1.1"/>`).join('') + '</g>', 'Stones']].map(([d, t]) => `<span><svg width="28" height="14" viewBox="0 0 28 14">${d}</svg>${t}</span>`).join('')}</div>` : '';
  side.innerHTML = `${tabs}<div class="rule"></div><div class="h" style="font-size:24px">${head[0]}</div><div class="meta" style="margin:4px 0 8px">${head[1]} · You are here: Dunmore</div>
    ${level === 'a' && scale !== 'local' ? '<div style="font-size:16px;line-height:1.5">Hover a place to learn more; click a discovered place to travel there.</div>' : ''}
    <div class="h2" style="margin:8px 0 4px">WHERE YOUR WORK IS</div>${work}${legend}
    <div style="margin-top:auto;font-size:14px;line-height:1.7">${level === 'a' ? '<div style="display:flex;gap:6px"><span class="btn' + (scale !== 'local' ? ' on' : '') + '">Map</span><span class="btn' + (scale === 'local' ? ' on' : '') + '">Local</span></div>' : '<div class="meta">Tab · the scales in turn · scroll to zoom within one</div>'}</div>`;
}
let painted = null;
window.mapsShow = async ({ level = 'b', scale = 'world' } = {}) => {
  const z = innerWidth / 1280, r = box.getBoundingClientRect(), w = Math.round(r.width - 12 * z), h = Math.round(r.height - 12 * z), k = z;
  box.className = 'mapbox ' + level; mc.width = w; mc.height = h; gl.style.display = 'none'; const ctx = mc.getContext('2d'); ctx.clearRect(0, 0, w, h);
  sidePanel(level, scale); const t0 = performance.now(); let st;
  if (level === 'a') st = (scale === 'world' ? drawWorldA : scale === 'region' ? drawRegionA : drawLocalA)(ctx, I, w, h, k);
  else if (level === 'c' && scale === 'world') { if (!painted) painted = paintWorld(gl, I, w, h); gl.style.display = 'block'; overlayWorldC(ctx, I, w, h, k, painted.proj); st = { tris: painted.tris, calls: painted.calls, renderMs: painted.ms, crowns: painted.crowns, roofs: painted.roofs }; }
  else st = (scale === 'world' ? drawWorldB : scale === 'region' ? drawRegionB : drawLocalB)(ctx, I, w, h, k);
  hint.textContent = level === 'a' ? 'Scroll to zoom, drag to pan.' : '';
  STATS[level + '-' + scale] = { ...st, drawMs: Math.round(performance.now() - t0), canvas: [w, h] };
  return STATS[level + '-' + scale];
};
const LV = ['a', 'b', 'c'].includes(Q.get('level')) ? Q.get('level') : 'c', SCL = SC[Q.get('scale')] ? Q.get('scale') : 'world';
try { await window.mapsShow({ level: LV, scale: SCL }); } catch (e) { window.__err = String(e && e.stack || e); console.error(e); }
addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const ks = Object.keys(SC), cur = ks.find(k => document.querySelector('.scales .on')?.textContent === SC[k]) || 'world'; window.mapsShow({ level: LV === 'a' ? 'b' : LV, scale: ks[(ks.indexOf(cur) + 1) % 3] }); } });
window.__maps = true; window.__done = true;
