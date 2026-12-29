/* global THREE */
// Two painted boards, so that whoever mends a ship is found by looking (Session 4059; Michael, 29 Dec 2026: "They are an unmarked NPC that is very hard to find"): a long one over the door of the harbour office
// at Portclare, read from the quay, and one on two posts beside the shipwright at Redmouth. The words are letters drawn on a canvas, in the paint of the ship's own name (world/ship-name.js).
import { G } from '../game/ctx.js';
import { lambert } from '../render/shared.js';
import { Mesher, SURF, kitMaterial } from './kit.js';
import { Zones } from './collide.js';
import { heightAt } from './land.js';

const BOARDS = [
  { id: 'portclare', region: 'coast', zone: 'coast', x: 442.24, z: 777, yaw: Math.PI / 2, y: () => Math.max(heightAt(434.4, 777), 2.6) + 0.35 + 3.12, wide: 3.5, high: 0.86, big: 'HARBOUR MASTER', small: 'Ships mended and raised', ink: ['#23405c', '#efe6cc', '#c9a03a'] },
  { id: 'redmouth', region: 'vale', zone: 'vale', x: 342.9, z: 346.3, yaw: 0.95, y: () => 1.35 + 1.75, wide: 1.9, high: 0.66, big: 'SHIPS', small: 'mended here', posts: 1.35, ink: ['#8a3222', '#efe6cc', '#c9a03a'] },
];
function face(b) {
  const W = 1024, H = Math.round(W * b.high / b.wide), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const paint = () => {
    let s = b.id.length * 7919; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; g.globalAlpha = 1; g.fillStyle = b.ink[0]; g.fillRect(0, 0, W, H); g.strokeStyle = b.ink[2]; g.lineWidth = H * 0.028; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H * 0.88);
    g.textAlign = 'center'; g.textBaseline = 'middle'; const put = (t, y, px, c) => { g.fillStyle = c; g.font = px + 'px "IM Fell English SC", Georgia, serif'; const w = g.measureText(t).width; if (w > W * 0.88) g.font = Math.floor(px * W * 0.88 / w) + 'px "IM Fell English SC", Georgia, serif'; g.fillText(t, W / 2, y); };
    put(b.big, H * 0.39, H * 0.46, b.ink[1]); put(b.small, H * 0.76, H * 0.25, b.ink[2]);
    for (let i = 0; i < 420; i++) { g.fillStyle = r() < 0.5 ? 'rgba(20,16,10,0.10)' : 'rgba(190,170,130,0.08)'; g.fillRect(r() * W, r() * H, 10 + r() * 90, 1 + r() * 2); } tx.needsUpdate = true;
  };
  paint(); if (document.fonts) document.fonts.load('100px "IM Fell English SC"').then(paint).catch(() => null); return tx;
}
function make(b) {
  const g = new THREE.Group(), M = new Mesher(4059 + b.id.length); g.name = 'harbour:board:' + b.id; M.at(0, 0, 0).ink(0x5a4630, SURF.wood, 0.1).box(0, 0, 0, b.wide / 2 + 0.05, b.high / 2 + 0.05, 0.035);
  if (b.posts) for (const s of [-1, 1]) M.ink(0x5c4a34, SURF.wood, 0.12).box(s * (b.wide / 2 - 0.12), -0.9, -0.08, 0.06, b.posts, 0.06);
  const wood = M.mesh('harbour:board'); wood.castShadow = true; g.add(wood); wood.material = kitMaterial(); const f = new THREE.Mesh(new THREE.PlaneGeometry(b.wide, b.high), lambert({ map: face(b), side: THREE.DoubleSide }, { key: 'harbourboard' })); f.name = 'harbour:words'; f.position.z = 0.045; g.add(f);
  const y = b.y(); g.position.set(b.x, y, b.z); g.rotation.y = b.yaw; G.scene.add(g); g.updateMatrixWorld(true); g.traverse((o) => { o.updateMatrix(); o.updateMatrixWorld(true); });
  if (b.posts) for (const s of [-1, 1]) Zones[b.zone].circle(b.x + s * (b.wide / 2 - 0.12) * Math.cos(b.yaw), b.z - s * (b.wide / 2 - 0.12) * Math.sin(b.yaw), 0.12, y - 2.2, y + 0.4); return g;
}
const made = {};
G.actors.push({ id: 'harbour:boards', team: 'folk', act: null, dead: true, zone: 'none', pos: { x: 0, y: -999, z: 0 }, hitting: () => false, update() { if (!G.started) return; for (const b of BOARDS) { const here = G.region === b.region && G.zone === b.zone && !!(G.builtOf[b.region] || b.region === 'vale' && G.built); if (here && !made[b.id]) made[b.id] = make(b); if (made[b.id]) made[b.id].visible = here; } } });
