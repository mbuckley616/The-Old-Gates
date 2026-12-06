// Fire in a Gatelands town at night (the look builder, Session 3074; the look sheets' *town-night* against P10b's Night, OG-147: "warm
// windows and a hearth's orange against cold blue"; the critic of 5 Dec: "the game has almost no warm light in this frame"). The
// windows are lit (S2809, S3067) and the square's four lamps glow (S3039); what P10b has and the town has not is open fire. Two props,
// in metres, beside people 1.6 to 1.9 m, each one merged mesh of iron and wood plus its flame:
//   fireBasket(THREE, o) -> { g, tris, flame: Vector3 }: the square's fire. A basket of iron straps 0.62 m across on a three-legged stand,
//     its rim at 1.05 m, split logs and coals in it, the flame 0.9 m tall over the rim. o.seed for the logs' lie.
//   wallTorch(THREE, o) -> { g, tris, flame }: a pitch torch in an iron bracket at a door, 2.05 m up, the torch 0.55 m long leaning
//     out 20°, its flame 0.32 m. The bracket's plate on the wall at z = 0, the torch out along +z.
// A flame is three crossed cards of one flame texture (additive, so it reads as light at any distance and the bloom takes it), its
// core a smaller pale card, and a halo point 2.4 m (basket) or 1.2 m (torch) across. No light is made here: the game's pool
// (`regLight`) gives the basket one of 9 m and each torch one of 6 m; a page makes its own.
// The functions take three.js as their first argument and import nothing, so the game's probe and this folder's page build the same
// props from the same text (the game has three.js 0.170 as a global; the page has the vendored module).

const P = { basket: { r: .31, rim: 1.05, deep: .34, legs: 3, flame: .9, halo: 2.4 }, torch: { up: 2.05, len: .55, lean: .35, flame: .32, halo: 1.2 },
  iron: [.09, .085, .08], wood: [.36, .25, .16], char: [.08, .06, .05], coal: [1, .38, .1] };
export const FIRE = P;

let _tex = null, _halo = null;
function flameTex(THREE) { if (_tex) return _tex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d');
  // a teardrop: a hot pale foot, orange flanks, a tongue to a point at the top; soft everywhere so a card's edge never shows
  const g = x.createRadialGradient(32, 100, 2, 32, 86, 60); g.addColorStop(0, 'rgba(255,240,200,1)'); g.addColorStop(.25, 'rgba(255,190,90,.95)');
  g.addColorStop(.55, 'rgba(255,110,30,.6)'); g.addColorStop(1, 'rgba(200,40,0,0)'); x.fillStyle = g;
  x.beginPath(); x.moveTo(32, 2); x.bezierCurveTo(44, 40, 62, 70, 56, 104); x.bezierCurveTo(50, 126, 14, 126, 8, 104); x.bezierCurveTo(2, 70, 20, 40, 32, 2); x.fill();
  _tex = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) _tex.colorSpace = THREE.SRGBColorSpace; return _tex; }
function haloTex(THREE) { if (_halo) return _halo; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.15, 'rgba(255,255,255,.5)'); g.addColorStop(.45, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); _halo = new THREE.CanvasTexture(c); return _halo; }

// the flame: three cards crossed at 60°, the core inside them, the halo; its foot at the origin
function flame(THREE, h, halo) { const g = new THREE.Group(), w = h * .55;
  const outer = new THREE.MeshBasicMaterial({ map: flameTex(THREE), color: new THREE.Color(1, .62, .3).multiplyScalar(2.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const core = new THREE.MeshBasicMaterial({ map: flameTex(THREE), color: new THREE.Color(1, .85, .6).multiplyScalar(2.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (let k = 0; k < 3; k++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), outer); q.rotation.y = k * Math.PI / 3; q.renderOrder = 4; g.add(q); }
  for (let k = 0; k < 2; k++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w * .5, h * .55).translate(0, h * .27, 0), core); q.rotation.y = k * Math.PI / 2 + .4; q.renderOrder = 5; g.add(q); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute([0, h * .45, 0], 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: haloTex(THREE), color: new THREE.Color(1, .42, .12), size: halo, sizeAttenuation: true, transparent: true, opacity: .75, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; pts.renderOrder = 6; g.add(pts); g.name = 'flame'; return g; }

// geometry helpers: every part takes a vertex colour and is merged into one mesh a prop
function painted(THREE, geo, rgb) { geo = geo.index ? geo.toNonIndexed() : geo; const n = geo.attributes.position.count, C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) C.set(rgb, i * 3); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(a)) geo.deleteAttribute(a); return geo; }
function merge(THREE, parts) { let n = 0; for (const p of parts) n += p.attributes.position.count; const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); col.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
// a rod from a to b of radius r and s sides
function rod(THREE, a, b, r, s = 5) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, L, s, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); g.applyQuaternion(q); const m = A.add(B).multiplyScalar(.5); g.translate(m.x, m.y, m.z); return g; }
const rng = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
function ironMat(THREE) { return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .25 }); }
function tris(g) { let t = 0; g.traverse(o => { if (o.isMesh) { const gg = o.geometry; t += (gg.index ? gg.index.count : gg.attributes.position.count) / 3; } }); return Math.round(t); }

export function fireBasket(THREE, o = {}) {
  const B = P.basket, r = rng(o.seed || 7), parts = [], I = P.iron, iron = geo => parts.push(painted(THREE, geo, I));
  // the stand: three legs splayed from under the basket to the ground, a ring tying them at knee height, a foot on each
  const legs = []; for (let k = 0; k < B.legs; k++) { const a = k / B.legs * Math.PI * 2 + .3; legs.push([Math.cos(a), Math.sin(a)]); }
  for (const [c, s] of legs) { iron(rod(THREE, [c * B.r * .55, B.rim - B.deep, s * B.r * .55], [c * .46, 0, s * .46], .022)); iron(new THREE.BoxGeometry(.09, .025, .09).translate(c * .46, .012, s * .46)); }
  iron(new THREE.TorusGeometry(.33, .012, 4, 14).rotateX(Math.PI / 2).translate(0, .42, 0));
  // the basket: a rim and a waist of straps, eight staves from the bowl's foot to the rim, flared, open between
  iron(new THREE.TorusGeometry(B.r, .016, 4, 18).rotateX(Math.PI / 2).translate(0, B.rim, 0));
  iron(new THREE.TorusGeometry(B.r * .72, .014, 4, 16).rotateX(Math.PI / 2).translate(0, B.rim - B.deep * .55, 0));
  iron(new THREE.CylinderGeometry(B.r * .42, B.r * .42, .02, 12).translate(0, B.rim - B.deep, 0));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; iron(rod(THREE, [Math.cos(a) * B.r * .42, B.rim - B.deep, Math.sin(a) * B.r * .42], [Math.cos(a) * B.r, B.rim + .04, Math.sin(a) * B.r], .011, 4)); }
  // the fuel: split logs leaning in, charred where the fire takes them, and a bed of coals that glows (its own unlit colour)
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + r() * .5, R = B.r * (.55 + r() * .2), y0 = B.rim - B.deep + .05;
    parts.push(painted(THREE, rod(THREE, [Math.cos(a) * R, y0, Math.sin(a) * R], [Math.cos(a) * .04, y0 + .3 + r() * .08, Math.sin(a) * .04], .035 + r() * .01, 5), k % 2 ? P.char : P.wood)); }
  const g = new THREE.Group(); g.name = 'fire basket';
  const m = new THREE.Mesh(merge(THREE, parts), ironMat(THREE)); m.castShadow = true; g.add(m);
  const coal = new THREE.Mesh(new THREE.SphereGeometry(B.r * .62, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .35, 1).translate(0, B.rim - B.deep + .03, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(...P.coal).multiplyScalar(1.6) })); g.add(coal);
  const f = flame(THREE, B.flame, B.halo); f.position.y = B.rim - B.deep * .5; g.add(f);
  return { g, tris: tris(g), flame: new THREE.Vector3(0, B.rim + B.flame * .35, 0) };
}

export function wallTorch(THREE, o = {}) {
  const T = P.torch, parts = [], iron = geo => parts.push(painted(THREE, geo, P.iron));
  // the bracket: a plate on the wall, an arm out, a ring the torch stands in, a stay under it to the plate
  iron(new THREE.BoxGeometry(.1, .2, .02).translate(0, T.up, .01));
  iron(rod(THREE, [0, T.up, .02], [0, T.up + .02, .16], .012, 4)); iron(rod(THREE, [0, T.up - .09, .02], [0, T.up + .01, .15], .01, 4));
  iron(new THREE.TorusGeometry(.035, .008, 4, 10).rotateX(Math.PI / 2 - T.lean).translate(0, T.up + .02, .16));
  // the torch: a staff through the ring, leaning out; its head wrapped and pitched (dark), the flame on it
  const d = [0, Math.cos(T.lean), Math.sin(T.lean)], at = s => [0, T.up + .02 + d[1] * s, .16 + d[2] * s];
  parts.push(painted(THREE, rod(THREE, at(-.22), at(T.len - .22), .02, 5), P.wood));
  parts.push(painted(THREE, rod(THREE, at(T.len - .34), at(T.len - .2), .034, 6), P.char));
  const g = new THREE.Group(); g.name = 'wall torch';
  const m = new THREE.Mesh(merge(THREE, parts), ironMat(THREE)); m.castShadow = true; g.add(m);
  const tip = at(T.len - .22), f = flame(THREE, T.flame, T.halo); f.position.set(...tip); g.add(f);
  return { g, tris: tris(g), flame: new THREE.Vector3(tip[0], tip[1] + T.flame * .35, tip[2]) };
}
