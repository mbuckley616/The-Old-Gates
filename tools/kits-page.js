/* The page's half of `tools/kits.mjs`: stands one piece of a kit at a time in an empty place of its own, draws it with the
   game's own renderer, and measures it. `tools/kits-list.js` says how each piece is called. Nothing here is the game's */
import { Zone } from '/src/world/collide.js';
import { U } from '/src/render/shared.js';
import { KITS, FLAT } from '/tools/kits-list.js';

const T = window.THREE, COLS = 6, ROWS = 6, TW = 240, TH = 184, LABEL = 42, HEAD = 46, SS = 2;
const MAN = 1.75, CUBE = 0.1;
let stage = null;

function light() {
  const s = new T.Scene(); s.background = new T.Color(0xb9b4a8).convertSRGBToLinear();
  s.add(new T.HemisphereLight(0xffffff, 0xa89e90, 1.7)); const d = new T.DirectionalLight(0xfff2dd, 2.0); d.position.set(-3, 5, 4); s.add(d, d.target); return s;
}
/* a grey figure as tall as the player, and a grey cube a hand wide: what a size is judged against */
function man() {
  const g = new T.Group(), m = new T.MeshLambertMaterial({ color: 0x6f747c }), add = (geo, y, z = 0) => { const o = new T.Mesh(geo, m); o.position.set(0, y, z); g.add(o); };
  add(new T.CylinderGeometry(0.2, 0.13, 0.62, 10), 1.14); add(new T.CylinderGeometry(0.15, 0.1, 0.84, 10), 0.42); add(new T.SphereGeometry(0.115, 12, 10), 1.63); return g;
}
function cube() { const o = new T.Mesh(new T.BoxGeometry(CUBE, CUBE, CUBE), new T.MeshLambertMaterial({ color: 0x6f747c })); o.position.y = CUBE / 2; const g = new T.Group(); g.add(o); return g; }

/* the corners of everything drawn, in the region's metres; `skip` by name leaves a mesh out of it */
function bounds(g) {
  const b = new T.Box3(), v = new T.Vector3();
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData.noSize) return; const p = o.geometry.attributes.position, r = o.geometry.drawRange, ix = o.geometry.index, n = Math.min(ix ? ix.count : p.count, r.count);
    for (let i = r.start; i < r.start + n; i++) { v.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); if (Number.isFinite(v.x + v.y + v.z)) b.expandByPoint(v); }
  });
  return b;
}
const m2 = (v) => (v < 0.005 ? 'flat' : v < 0.995 ? (Math.round(v * 100) / 100).toFixed(2) : (Math.round(v * 10) / 10).toFixed(1));

/* what one meets of it: nothing, a body that stops one, a floor that holds one */
function touch(z) { const box = z.n > 0, fl = z.floors.length > 0; return box ? (fl ? 'solid, stood on' : 'solid') : fl ? 'stood on' : 'no'; }

function one(kit, p) {
  const [name, what, draw, o = {}] = p, zone = new Zone('sheet', 0), g = new T.Group(), at = kit.land ? FLAT.find() : [0, 0, 0];
  const K = kit.make(zone, g, at); draw(K, zone, g, at); kit.finish(K, g, zone, at); const lone = o.one && one(kit, [name, what, o.one, { ...o, one: null }]); if (lone) lone.g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
  const b = bounds(g); if (b.isEmpty()) throw new Error('nothing was drawn');
  const y0 = at[1], low = o.hang ? b.min.y : Math.max(b.min.y, Math.min(y0, b.max.y - 0.01)), size = [b.max.x - b.min.x, b.max.z - b.min.z, b.max.y - low];
  b.min.y = Math.max(b.min.y, y0 - (o.under || 0.02)); if (b.max.y <= b.min.y) b.max.y = b.min.y + 0.02;
  const up = o.hang ? [b.min.y - at[1], b.max.y - at[1]] : null; /* (read before the picture trims it) */
  const zs = [b.min.z - at[2], b.max.z - at[2]], off = Math.abs(zs[0] + zs[1]) > 0.03 ? zs : null;   /* its place is not its middle: how far it goes to either side of it */
  return { g, b, y0, up: lone ? lone.up : up, off: lone ? lone.off : off, call: asked(p), size: lone ? lone.size : size, solid: lone ? lone.solid : touch(zone), name, what, o, back: !!(o.back ?? kit.back) };
}

function shoot(r, t) {
  const R = G.renderer, { g, b, y0, o, back } = r, s = light(), big = Math.max(...r.size) > 0.62, f = big ? man() : cube(), side = back ? -1 : 1, mid = b.getCenter(new T.Vector3());
  s.add(g); const fx = back ? b.max.x + (big ? 0.45 : 0.12) : b.min.x - (big ? 0.45 : 0.12), fz = o.wall ? b.min.z + (big ? 0.3 : 0.08) : r.size[1] > 1.2 && !o.hang ? (back ? b.min.z : b.max.z) : big ? Math.min(mid.z + side * 0.3, b.max.z) : mid.z;
  const fy = !big && b.min.y > y0 + 0.3 ? b.min.y : y0; f.position.set(fx, fy, fz); s.add(f);
  const all = b.clone(); all.expandByPoint(new T.Vector3(fx - (big ? 0.2 : 0.05), fy, fz)); all.expandByPoint(new T.Vector3(fx + (big ? 0.2 : 0.05), fy + (big ? MAN : CUBE), fz));
  const span = all.getSize(new T.Vector3()).length(), c = all.getCenter(new T.Vector3());
  if (o.ground !== 0) { const q = new T.Mesh(new T.CircleGeometry(span * 4, 48), new T.MeshLambertMaterial({ color: 0x9a9284 })); q.rotation.x = -Math.PI / 2; q.position.set(c.x, Math.min(fy, y0) - 0.004, c.z); s.add(q); }
  if (o.wall) { const q = new T.Mesh(new T.PlaneGeometry(span * 8, span * 8), new T.MeshLambertMaterial({ color: 0xa9a395, side: T.DoubleSide })); q.position.set(c.x, c.y, b.min.z - 0.004); s.add(q); }
  /* from in front, a little to its right and a little over it: far enough that every corner is in the picture */
  const yaw = (o.yaw === undefined ? 0.5 : o.yaw) + (back ? Math.PI : 0), up = o.up === undefined ? 0.3 : o.up, d = new T.Vector3(Math.sin(yaw) * Math.cos(up), Math.sin(up), Math.cos(yaw) * Math.cos(up)), cam = new T.PerspectiveCamera(24, TW / TH, span * 0.05, span * 60);
  const right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), top = new T.Vector3().crossVectors(d, right), ty = Math.tan(12 * Math.PI / 180) * 0.92, tx = ty * TW / TH, v = new T.Vector3(); let dist = 0;
  for (let i = 0; i < 8; i++) { v.set(i & 1 ? all.max.x : all.min.x, i & 2 ? all.max.y : all.min.y, i & 4 ? all.max.z : all.min.z).sub(c); dist = Math.max(dist, v.dot(d) + Math.max(Math.abs(v.dot(right)) / tx, Math.abs(v.dot(top)) / ty)); }
  cam.position.copy(c).addScaledVector(d, dist); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(true);
  g.traverse((m) => { m.frustumCulled = false; }); R.setRenderTarget(null); R.render(s, cam); t(R.domElement);
  g.traverse((m) => { if (m.isMesh) m.geometry.dispose(); });
}

/* the call as the sheet makes it, where it is one plain call: what its numbers come to can then be read beside its size */
function asked(p) { const s = (p[3] && p[3].one || p[2]).toString().replace(/\s+/g, ' '), m = s.match(/^\(\w+(?:, \w+)*\) => (?:\w+\.ink\([^()]*\)\.|\w+\.THINGS\.|\w+\.)(\w+)(\(.*\))$/); return m && m[1] === p[0].split(/[ ,]/)[0].replace('THINGS.', '') && m[2].length < 90 && !/=>|at\[/.test(m[2]) ? m[1] + m[2].replace(/\b(IN|PC|FC|CC)\./g, (q) => ({ IN: 'W.', PC: 'P.', FC: 'C.', CC: 'C.' })[q.slice(0, 2)]) : ''; }

/* one kit: its sheets as JPEG data URLs and a row for each piece */
window.kitSheets = function kitSheets(id, most) {
  const kit = KITS.find((k) => k.id === id), R = G.renderer, rows = [], sheets = [], bad = [];
  U.uTime.value = 20;   /* flames stand at the same moment every time, so a sheet changes only when its kit does */
  if (!stage) { stage = 1; R.setPixelRatio(1); R.shadowMap.enabled = false; R.autoClear = true; R.setScissorTest(false); } R.setSize(TW * SS, TH * SS, false); R.setViewport(0, 0, TW * SS, TH * SS);
  const made = []; for (const p of kit.pieces) { try { made.push(one(kit, p)); } catch (e) { bad.push(`${id}: ${p[0]}: ${e.message}`); } }
  for (let from = 0; from < made.length; from += COLS * ROWS) {
    const list = made.slice(from, from + COLS * ROWS), cols = Math.min(COLS, Math.max(4, list.length)), c = document.createElement('canvas'), n = Math.ceil(list.length / cols); c.width = cols * TW; c.height = HEAD + n * (TH + LABEL);
    const x = c.getContext('2d'); x.fillStyle = '#211c16'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
    x.fillStyle = '#f0e8d6'; x.font = 'bold 19px Georgia, serif'; x.fillText(kit.title + (made.length > COLS * ROWS ? ` (${from / (COLS * ROWS) + 1})` : ''), 8, 20); x.font = '13px Georgia, serif'; x.fillStyle = '#bdb29c'; x.fillText(`src/world/${kit.file}   ·   the grey figure is 1.75 m, the grey cube 10 cm   ·   across × deep × high, in metres`, 8, 38, c.width - 16);
    list.forEach((r, i) => {
      const dx = (i % cols) * TW, dy = HEAD + Math.floor(i / cols) * (TH + LABEL);
      try { shoot(r, (el) => x.drawImage(el, dx + 2, dy, TW - 4, TH)); } catch (e) { bad.push(`${id}: ${r.name}: drawn: ${e.message}`); }
      const s = r.size.map(m2).join(' × '); x.fillStyle = '#f0e8d6'; x.font = 'bold 15px Georgia, serif'; x.fillText(r.name, dx + 6, dy + TH + 16, TW - 12); x.fillStyle = '#bdb29c'; x.font = '12.5px Georgia, serif'; x.fillText(s + (r.solid === 'no' ? '' : '   ·   ' + r.solid), dx + 6, dy + TH + 33, TW - 12);
      rows.push({ name: r.name, what: r.what, size: s, solid: r.solid, call: r.call, up: r.up && r.up.map((v) => v.toFixed(2)), off: r.off && r.off.map((v) => v.toFixed(2).replace('-', '−')) });
    });
    let q = 0.86, url; do { url = c.toDataURL('image/jpeg', q); q -= 0.06; } while (url.length * 0.75 > most && q > 0.4); sheets.push(url);
  }
  return { rows, sheets, bad };
};
window.kitList = () => KITS.map(({ id, file, title, what, begin, left = [], pieces, cls, over, call }) => ({ id, file, title, what, begin, left, cls, over, call, pieces: pieces.map((p) => p[0]) }));
