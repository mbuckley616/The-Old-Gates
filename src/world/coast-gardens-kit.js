/* global THREE */
/* What the garden terraces are built with (Session 3705): a mason who draws and makes solid in the one call. `Mason` holds
   the piece's meshes: `s` stone, `t` stairs' treads, `p` paving, `v` what is green and clipped, `d` the fine things seen from
   near by, and `f` what stands for them from far off. Everything runs along x or along z, so nothing here is turned */
import { Mesher, SURF, kitMaterial } from './kit.js';
import { lambert } from '../render/shared.js';

export const C = { stone: 0xd9c9a4, light: 0xe9dcbc, dark: 0xa89673, wet: 0x7d7a62, gravel: 0xcdb98e, flag: 0xc9b994, iron: 0x26282a, gilt: 0xd9a441, wood: 0x6d5236, box: 0x3f5f2a, yew: 0x2b4526, bright: 0x587a35, clay: 0xb4683f, bronze: 0x4d5a48 };

/* a turned thing (an urn, a baluster, a clipped cone): `prof` is [radius, height] from its foot up; rounded to the light */
export function lathe(M, x, y, z, prof, seg = 8, ka = 0.75) {
  const n = prof.length, top = prof[n - 1][1] - prof[0][1] || 1, N = prof.map((p, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1; return [dh / l, -dr / l]; });
  const c = M.col, put = (i, j) => { const a = (j % seg) / seg * Math.PI * 2, C0 = Math.cos(a), S0 = Math.sin(a), [r, h] = prof[i], [nr, ny] = N[i], k = ka + (1 - ka) * (h - prof[0][1]) / top; M.p.push(x + C0 * r, y + h, z + S0 * r); M.n.push(C0 * nr, ny, S0 * nr); M.c.push(c.r * k, c.g * k, c.b * k); M.s.push(M.surf, 0); };
  for (let i = 1; i < n; i++) for (let j = 0; j < seg; j++) { if (prof[i][0] > 1e-3) { put(i - 1, j); put(i, j); put(i, j + 1); } if (prof[i - 1][0] > 1e-3) { put(i - 1, j); put(i, j + 1); put(i - 1, j + 1); } }
  return M;
}
export const dome = (r, h, y0 = 0, k = 6) => Array.from({ length: k + 1 }, (_, i) => { const a = i / k * Math.PI / 2; return [Math.cos(a) * r, y0 + Math.sin(a) * h]; });
/* a face through four corners that looks the way (nx, ny, nz) points, however they were given */
export function look(M, a, b, c, d, nx, ny, nz, ka = 1, kb = 1) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], s = (u[1] * v[2] - u[2] * v[1]) * nx + (u[2] * v[0] - u[0] * v[2]) * ny + (u[0] * v[1] - u[1] * v[0]) * nz;
  return s >= 0 ? M.quad(a, b, c, d, ka, ka, kb, kb) : M.quad(b, a, d, c, ka, ka, kb, kb);
}

/* the kit's own stone with its great courses halved: a terrace wall is seen from arm's length, and at the kit's size a stone
   is as big as a door. The rest of the material is the kit's, word for word */
let ashlar = null;
function ashlarMaterial() {
  if (ashlar) return ashlar; const k = kitMaterial(), a = k.clone(); a.onBeforeCompile = (sh, rr) => { k.onBeforeCompile(sh, rr); sh.fragmentShader = sh.fragmentShader.replace('vec2(2.6, 1.3)', 'vec2(1.24, 0.62)'); }; a.customProgramCacheKey = () => k.customProgramCacheKey() + ':gardens'; return (ashlar = a);
}
/* clipped green: leaves too small to draw, as a grain of light and dark that also turns the light */
let green = null;
export function greenMaterial() {
  return green || (green = lambert({ vertexColors: true }, { key: 'gardens-green', vpars: 'varying vec3 vWN;', vnormal: 'vWN = normal;', fpars: 'uniform sampler2D noiseTex; varying vec3 vWN; float gLeaf;',
    fcolor: /* glsl */`{ vec3 nn = abs(vWN); vec2 uv = nn.y > 0.6 ? vWPos.xz : (nn.x > nn.z ? vWPos.zy : vWPos.xy); float d = length(vWPos - cameraPosition), k = smoothstep(70.0, 12.0, d);
      float a = texture2D(noiseTex, uv * 1.7).b, b = texture2D(noiseTex, uv * 0.6 + 0.3).a, c = texture2D(noiseTex, uv * 0.07).r; gLeaf = mix(0.5, a * 0.65 + b * 0.35, 0.35 + 0.65 * k);
      diffuseColor.rgb *= (0.42 + 1.1 * gLeaf) * (0.82 + 0.36 * c); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.25, 0.7), smoothstep(0.66, 0.85, a) * k * 0.7); }`,
    fnormal: 'normal = normalize(normal + (vec3(texture2D(noiseTex, vWPos.zy * 1.9 + vWPos.x).r, texture2D(noiseTex, vWPos.xz * 1.9).g, texture2D(noiseTex, vWPos.xy * 1.9 + vWPos.z).b) - 0.5) * 0.9);',
    flight: 'outgoingLight += diffuseColor.rgb * uSkyColor * 0.12;' }));
}

export class Mason {
  constructor(zone) { this.zone = zone; for (const [i, k] of ['s', 't', 'p', 'v', 'd', 'f'].entries()) { this[k] = new Mesher(37050 + i); this[k].at(0, 0, 0); } this.s.ink(C.stone, SURF.slab, 0.05); }
  /* a block by its two corners: drawn, solid, and stood on */
  block(x0, x1, y0, y1, z0, z1, o = {}) {
    const M = o.in || this.s, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2; M.box(cx, (y0 + y1) / 2, cz, hx, (y1 - y0) / 2, hz, 0, o.foot || 0.9, o.skip || 0);
    if (o.solid !== false) { this.zone.box(cx, cz, hx, hz, 0, y0, y1); if (o.stand !== false) this.zone.floor(cx, cz, hx, hz, 0, y1, o.high); } return this;
  }
  /* low stone one steps up on: a rim, a bed, a kerb: a floor and nothing that stops */
  low(x0, x1, y0, y1, z0, z1, hex = C.light, surf = SURF.plain) { this.s.ink(hex, surf, 0.05).box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, 0.8, 2); this.zone.floor((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, y1); return this; }
  /* paving laid on the land */
  pave(x0, x1, z0, z1, y, hex = C.gravel, surf = SURF.plain) { if (x1 - x0 < 0.01 || z1 - z0 < 0.01) return this; this.p.ink(hex, surf, 0.03); this.p.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]); return this; }
  /* gravel over a box but for the holes in it: cut into bands at the holes' own lines */
  gravel(x0, x1, z0, z1, y, holes = []) {
    const zs = [...new Set([z0, z1, ...holes.flatMap((h) => [h[2], h[3]])])].filter((z) => z >= z0 && z <= z1).sort((a, b) => a - b);
    for (let i = 1; i < zs.length; i++) { const a = zs[i - 1], b = zs[i], m = (a + b) / 2, H = holes.filter((h) => h[2] < m && h[3] > m && h[1] > x0 && h[0] < x1).sort((p, q) => p[0] - q[0]); let x = x0; for (const h of H) { if (h[0] > x) this.pave(x, h[0], a, b, y); x = Math.max(x, h[1]); } if (x < x1) this.pave(x, x1, a, b, y); } return this;
  }
  /* a hedge clipped square. One too tall to step over stops a body, and its top will bear one */
  hedge(x0, x1, y0, y1, z0, z1, hex = C.box) {
    this.v.ink(hex, 0, 0.08).box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, 0, 0.5, 2);
    const a = [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2]; this.zone.box(...a, 0, y0 - 0.5, y1); this.zone.floor(...a, 0, y1); return this;
  }
  /* a balustrade from a to b along x or z, its foot at y. `piers`: at its ends too */
  rail(ax, az, bx, bz, y, o = {}) {
    const n = Math.hypot(bx - ax, bz - az); if (n < 0.3) return this; const ux = (bx - ax) / n, uz = (bz - az) / n, along = (t, w, y0, y1, l, M) => M.box(ax + ux * t, (y0 + y1) / 2, az + uz * t, Math.abs(ux) * l + Math.abs(uz) * w, (y1 - y0) / 2, Math.abs(uz) * l + Math.abs(ux) * w, 0, 0.85, 2);
    const H = 0.82, D = this.d.ink(C.light, SURF.plain, 0.05); along(n / 2, 0.17, y, y + 0.14, n / 2, D); along(n / 2, 0.19, y + H - 0.13, y + H, n / 2, D);
    const k = Math.max(1, Math.round(n / 6)), P = n / k; for (let i = 0; i < k; i++) { const m = Math.floor((P - 0.6) / 0.42); for (let j = 0; j < m; j++) { const t = i * P + 0.3 + (P - 0.6) * (j + 0.5) / m; lathe(D, ax + ux * t, y + 0.13, az + uz * t, [[0.075, 0], [0.05, 0.08], [0.105, 0.24], [0.05, 0.46], [0.08, 0.57]], 5); } }
    this.f.ink(C.dark, SURF.plain, 0.03); along(n / 2, 0.1, y, y + H - 0.12, n / 2, this.f); this.f.ink(C.light, SURF.plain, 0.03); along(n / 2, 0.19, y + H - 0.14, y + H, n / 2, this.f);
    for (let i = 0; i <= k; i++) { const x = ax + ux * i * P, z = az + uz * i * P, M = this.s.ink(C.light, SURF.plain, 0.05); M.box(x, y + 0.45, z, 0.26, 0.45, 0.26, 0, 0.85, 2); M.box(x, y + 0.94, z, 0.31, 0.05, 0.31); this.zone.box(x, z, 0.28, 0.28, 0, y - 0.3, y + 0.99); this.zone.floor(x, z, 0.28, 0.28, 0, y + 0.99); const q = o.on && o.on(i, k); if (q) this[q](x, y + 0.99, z); }
    this.zone.wall(ax, az, bx, bz, 0.36, y - 0.3, y + H); this.zone.floor((ax + bx) / 2, (az + bz) / 2, Math.abs(bx - ax) / 2 + Math.abs(uz) * 0.18, Math.abs(bz - az) / 2 + Math.abs(ux) * 0.18, 0, y + H); return this;
  }
  urn(x, y, z, k = 1) { lathe(this.d.ink(C.light, SURF.plain, 0.04), x, y, z, [[0.2, 0], [0.2, 0.07], [0.08, 0.13], [0.09, 0.2], [0.27, 0.36], [0.33, 0.55], [0.26, 0.66], [0.36, 0.74], [0.3, 0.75]].map(([r, h]) => [r * k, h * k]), 10); lathe(this.f.ink(C.light, SURF.plain, 0.04), x, y, z, [[0.1 * k, 0], [0.34 * k, 0.55 * k], [0.3 * k, 0.75 * k]], 4); this.zone.circle(x, z, 0.28 * k, y - 0.1, y + 0.74 * k); lathe(this.v.ink(C.bright, 0, 0.1), x, y + 0.7 * k, z, dome(0.32 * k, 0.3 * k), 7, 0.6); return this; }
  ball(x, y, z) { lathe(this.d.ink(C.light, SURF.plain, 0.04), x, y, z, [[0.12, 0], [0.09, 0.08], [0.2, 0.18], [0.24, 0.32], [0.19, 0.48], [0, 0.57]], 9); this.zone.circle(x, z, 0.22, y - 0.1, y + 0.55); return this; }
  cone(x, y, z, r = 0.8, h = 3, hex = C.yew) { lathe(this.v.ink(hex, 0, 0.06), x, y, z, [[r * 0.8, 0], [r, 0.25], [r * 0.62, h * 0.45], [r * 0.25, h * 0.85], [0, h]], 10, 0.55); this.zone.circle(x, z, r * 0.7, y - 0.5, y + h * 0.75); return this; }
  /* a flight down 5.5 m or so: from (x, z) at y1, going (dx, dz), `w` wide to its two sides, between solid parapets where
     `side` asks for them (-1, 1, or both). Drawn tread by tread; walked as a slope through the treads' middles */
  flight(x, z, dx, dz, w, y1, y0, side = [-1, 1]) {
    const n = Math.round((y1 - y0) / 0.1618), rise = (y1 - y0) / n, tread = 0.324, run = n * tread, px = Math.abs(dz), pz = Math.abs(dx), h = w / 2, P = (u, y, v) => [x + dx * u + px * v, y, z + dz * u + pz * v], T = this.t.ink(C.flag, SURF.plain, 0.08), S = this.s;
    for (let i = 0; i < n; i++) { const a = i * tread, b = a + tread, y = y1 - (i + 1) * rise; look(T, P(a, y + rise, -h), P(a, y + rise, h), P(a, y, h), P(a, y, -h), dx, 0, dz, 0.95, 0.72); look(T, P(a, y, -h), P(a, y, h), P(b, y, h), P(b, y, -h), 0, 1, 0); }
    const cx = x + dx * run / 2, cz = z + dz * run / 2, ex = Math.abs(dx) * run / 2 + px * h, ez = Math.abs(dz) * run / 2 + pz * h, sg = dx + dz, y = (u) => y1 - Math.min(1, Math.max(0, u / run)) * (y1 - y0);
    this.zone.floor(cx, cz, ex, ez, 0, dx ? (lx) => y(run / 2 + lx * sg) : (lx, lz) => y(run / 2 + lz * sg));
    const m = Math.ceil(run / 1.1); for (let i = 0; i < m; i++) { const u = (i + 0.5) * run / m, l = run / m / 2, q = P(u, 0, 0); this.zone.box(q[0], q[2], Math.abs(dx) * l + px * h, Math.abs(dz) * l + pz * h, 0, y0 - 1, y(u + l) - 0.45); }
    for (const s of side) { const a = s * h, b = s * (h + 0.34), O = 0.8; S.ink(C.stone, SURF.slab, 0.04); look(S, P(0, y0 - 0.2, b), P(run, y0 - 0.2, b), P(run, y0 + O, b), P(0, y1 + O, b), px * s, 0, pz * s, 0.85, 1); S.ink(C.light, SURF.plain, 0.04); look(S, P(0, y1 - 0.4, a), P(run, y0 - 0.4, a), P(run, y0 + O, a), P(0, y1 + O, a), -px * s, 0, -pz * s, 0.85, 1); const e = s * (h - 0.05), g = s * (h + 0.4); look(S, P(-0.05, y1 + O, e), P(run + 0.05, y0 + O, e), P(run + 0.05, y0 + O, g), P(-0.05, y1 + O, g), 0, 1, 0); look(S, P(-0.05, y1 + O, g), P(run + 0.05, y0 + O, g), P(run + 0.05, y0 + O - 0.12, g), P(-0.05, y1 + O - 0.12, g), px * s, 0, pz * s); look(S, P(run, y0 - 0.2, a), P(run, y0 - 0.2, b), P(run, y0 + O, b), P(run, y0 + O, a), dx, 0, dz);
      const k = Math.ceil(run / 0.55); for (let i = 0; i < k; i++) { const u = (i + 0.5) * run / k, q = P(u, 0, s * (h + 0.17)), l = run / k / 2; this.zone.box(q[0], q[2], Math.abs(dx) * l + px * 0.17, Math.abs(dz) * l + pz * 0.17, 0, y0 - 1, y(u) + O); }
      { const c = P(run / 2, 0, s * (h + 0.17)); this.zone.floor(c[0], c[2], Math.abs(dx) * run / 2 + px * 0.17, Math.abs(dz) * run / 2 + pz * 0.17, 0, dx ? (lx) => y(run / 2 + lx * sg) + O : (lx, lz) => y(run / 2 + lz * sg) + O); }
      const q = P(run + 0.26, 0, s * (h + 0.17)); S.box(q[0], y0 + 0.5, q[2], 0.27, 0.52, 0.27, 0, 0.85, 2).box(q[0], y0 + 1.05, q[2], 0.32, 0.05, 0.32); this.zone.box(q[0], q[2], 0.29, 0.29, 0, y0 - 1, y0 + 1.1); this.zone.floor(q[0], q[2], 0.29, 0.29, 0, y0 + 1.1); this.ball(q[0], y0 + 1.1, q[2]); }
    return run;
  }
  /* a stone seat, its back to (-dx, -dz) */
  bench(x, y, z, dx, dz) { const along = Math.abs(dz) > 0, hx = along ? 0.95 : 0.26, hz = along ? 0.26 : 0.95, D = this.d.ink(C.light, SURF.plain, 0.05); D.box(x, y + 0.43, z, hx, 0.06, hz); for (const s of [-0.68, 0.68]) D.box(x + (along ? s : 0), y + 0.19, z + (along ? 0 : s), along ? 0.12 : 0.2, 0.19, along ? 0.2 : 0.12, 0, 0.7, 3); this.zone.box(x, z, hx, hz, 0, y - 0.3, y + 0.49); this.zone.floor(x, z, hx, hz, 0, y + 0.49); return this; }
  /* a lantern on an iron stem; its glass is lit as the city's windows are */
  lantern(x, y, z, h = 2.7) {
    const D = this.d.ink(C.light, SURF.plain, 0.04); D.box(x, y + 0.2, z, 0.2, 0.2, 0.2, 0, 0.8, 2); lathe(D.ink(C.iron, SURF.plain, 0.02), x, y + 0.4, z, [[0.09, 0], [0.05, 0.25], [0.04, h - 0.6], [0.12, h - 0.5]], 6); D.ink(C.iron, SURF.plain, 0.02).drum(x, y + h + 0.36, z, 0.2, 0.02, 0.2, 6, false).drum(x, y + h - 0.1, z, 0.13, 0.13, 0.04, 6); D.ink(0xffd9a0, SURF.window, 0.02).drum(x, y + h - 0.06, z, 0.1, 0.16, 0.42, 6, false); this.f.ink(0xffd9a0, SURF.window, 0.02).box(x, y + h + 0.15, z, 0.14, 0.22, 0.14);
    this.zone.box(x, z, 0.2, 0.2, 0, y - 0.3, y + 0.4); this.zone.circle(x, z, 0.09, y, y + h + 0.5); this.lamps.push({ x, y: y + h + 0.1, z }); return this;
  }
  lamps = [];
  meshes(name) { const m = {}; for (const [k, n] of [['s', 'stone'], ['t', 'stair'], ['p', 'paving'], ['v', 'green'], ['d', 'fine'], ['f', 'far']]) { m[k] = this[k].mesh(name + ':' + n); m[k].material = k === 'v' ? greenMaterial() : k === 's' ? ashlarMaterial() : kitMaterial(); } return m; }
}
