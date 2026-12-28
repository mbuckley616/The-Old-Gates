/* global THREE */
/* Her name on her stern, in Gervase's white paint (Session 3931): one board over her windows, between the two gilded lines. `Name.on(root)` puts one on a ship,
   the broken one in the yard or your own at sea, and each is painted again when she is given another. What is painted is letters and nothing else
   (`shipName`, game/one-tag.js), drawn on a canvas as text */
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { SHIP } from './ship.js';
import { shipName } from '../game/one-tag.js';

const W = 1024, H = 160, WIDE = 4.3, HIGH = WIDE * H / W, L = SHIP.len / 2; let cv = null, tex = null, mat = null, geo = null, had = null, asked = false; const boards = new Set();
function paint() {
  const n = shipName(); for (const b of boards) b.visible = !!n; if (!cv || n === had) return; had = n; const c = cv.getContext('2d'); c.clearRect(0, 0, W, H); if (!n) return;
  let px = 118; const set = () => { c.font = px + 'px "IM Fell English SC", Georgia, serif'; }; set(); const w = c.measureText(n).width; if (w > W - 60) { px = Math.floor(px * (W - 60) / w); set(); }
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = '#efe9da'; c.lineWidth = 3; c.fillText(n, W / 2, H * 0.52); c.strokeText(n, W / 2, H * 0.52);
  /* a brush, not a press: thin here and there, where the oak shows through */
  c.globalCompositeOperation = 'destination-out'; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,' + (0.08 + 0.2 * r()).toFixed(2) + ')'; c.fillRect(r() * W, r() * H, 4 + r() * 46, 1 + r() * 2); } c.globalCompositeOperation = 'source-over'; tex.needsUpdate = true;
}
export const Name = {
  /* on whichever part of her is hers: a child of her root, in her own space */
  on(root) {
    if (!cv) {
      cv = document.createElement('canvas'); cv.width = W; cv.height = H; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      mat = lambert({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { key: 'shipname' }); geo = new THREE.PlaneGeometry(WIDE, HIGH);
    }
    let b = root.getObjectByName('ship:name'); if (!b) { b = new THREE.Mesh(geo, mat); b.name = 'ship:name'; b.position.set(0, Name.y, L + 0.05); b.renderOrder = 2; root.add(b); boards.add(b); b.updateMatrix(); }
    /* the letters may not have come when she is first drawn */
    if (!asked && document.fonts) { asked = true; document.fonts.load('118px "IM Fell English SC"').then(() => { had = null; paint(); }).catch(() => null); } paint(); return b;
  },
  off(root) { const b = root.getObjectByName('ship:name'); if (b) { boards.delete(b); b.removeFromParent(); } },
  y: 4.82, paint,
};
G.on('shipname', paint);
G.nameShipOn = (root) => Name.on(root); if (G.sail && G.sail.on && G.sail.ship) Name.on(G.sail.ship.root);
