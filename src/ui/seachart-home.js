/* The home island as the chart has it (Session 3858; his chart is ui/seachart-ink.js). The land of its regions is made in squares two kilometres across, and drawn small it looked it: a west coast with corners, and mountains
   round each square like the walls of a house. A sailor's chart is right where a sailor goes, and by hearsay behind that. So the east shore, which one passes, with its harbours, river mouths and inlets, is the game's own
   but for the wavering of a pen; the west and the north are a coast set down by hand; and the heights are ranges, set by hand where the game's mountains stand. It is for the chart only: the land, the sea's rough copy of it
   (world/sea.js) and the regions' own maps know nothing of it. */
import { clamp, fbm, lerp, smooth } from '../core/util.js';

/* the shore by hand, from Redmouth's south head round by the west to the north cape. The last four only close it, out where the true shore is drawn instead */
const SHORE = [[830, 1010], [640, 1290], [330, 1230], [60, 1430], [-330, 1350], [-560, 1130], [-880, 1190], [-1130, 1470], [-1540, 1340], [-1790, 1110], [-2240, 1170], [-2590, 1400], [-3000, 1170], [-3190, 800], [-3050, 470],
  [-3360, 240], [-3640, -60], [-3480, -410], [-3130, -620], [-3170, -930], [-3450, -1190], [-3310, -1570], [-2890, -1720], [-2540, -1960], [-2690, -2300], [-2580, -2700], [-2230, -2850], [-2190, -3150], [-2440, -3480], [-2020, -3650],
  [-1580, -3550], [-1250, -3800], [-820, -3900], [-490, -3650], [-120, -3550], [260, -3740], [620, -3640], [900, -3470], [1300, -3400], [2300, -3300], [2300, 0], [1300, 420], [1000, 800]];
/* the ranges: how high (1 is the highest there is), how wide to each side in metres, and the line of the ridge */
const RANGES = [
  [1, 500, [[-2760, -1500], [-2380, -1960], [-2200, -2420], [-1800, -2700], [-1560, -3150]]], [0.86, 400, [[-1560, -3150], [-1000, -3380], [-620, -3130], [-170, -3330]]],   /* the Ferrous Mountains, round Ironhaven's lake */
  [0.5, 330, [[-1800, -2700], [-1420, -2520], [-1230, -2590]]], [0.7, 340, [[-170, -3330], [60, -2950], [330, -2640]]], [0.42, 250, [[70, -2180], [-130, -1850], [120, -1560]]],   /* a spur of them, and two broken pieces between it and the Coast */
  [0.9, 430, [[-1420, -1290], [-900, -930], [-430, -1080], [100, -800], [590, -1010], [1010, -760]]],                                /* over the vale, and the Old Gate under them */
  [0.62, 330, [[-900, -930], [-1130, -560], [-930, -250]]], [0.58, 320, [[-1000, 330], [-1130, 640], [-930, 960]]],                /* the vale's west, with the pass between */
  [0.5, 380, [[-2900, -1130], [-2700, -800], [-3060, -330], [-2850, 90], [-2560, 330], [-2700, 820]]],                                          /* the far west */
  [0.36, 260, [[-2350, -420], [-1960, -270], [-1560, -430]]],                                                                      /* the Deepwood's scarp */
  [0.4, 270, [[-120, 1090], [260, 930], [540, 1040]]], [0.28, 250, [[640, -2960], [1080, -2900]]], [0.26, 220, [[620, -1980], [960, -1890]]],
];
export const BOX = [-4100, -4150, 2100, 1800];
/* how far the true shore holds, 0 to 1: from a line that runs down behind the east coast */
const EAST = [[-3600, 1250], [-3250, 1000], [-3000, 480], [-1100, 480], [-500, 330], [650, 330], [900, 700], [1100, 1500]];
const east = (x, z) => { let i = 1; while (i < EAST.length - 1 && EAST[i][0] < z) i++; const a = EAST[i - 1], b = EAST[i], X = lerp(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]), 0, 1)); return smooth(X - 260, X, x); };
const seg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); };
const G = 50, NX = Math.ceil((BOX[2] - BOX[0]) / G) + 2, NZ = Math.ceil((BOX[3] - BOX[1]) / G) + 2, D = new Float32Array(NX * NZ), M = new Float32Array(NX * NZ);
/* the slow part, on a net of fifty metres, a row at a time */
export function* setHome() {
  for (let j = 0; j < NZ; j++) { for (let i = 0; i < NX; i++) {
    const x = BOX[0] + i * G, z = BOX[1] + j * G, k = j * NX + i; let d = 1e9, c = false; for (let a = 0, b = SHORE.length - 1; a < SHORE.length; b = a++) { const p = SHORE[a], q = SHORE[b]; d = Math.min(d, seg(x, z, p, q)); if ((p[1] > z) !== (q[1] > z) && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } D[k] = c ? d : -d;
    const wx = x + fbm(x * 0.0021, z * 0.0021, 3, 5) * 210, wz = z + fbm(x * 0.0021 + 31, z * 0.0021, 3, 9) * 210; let m = 0; for (const [amp, wide, pts] of RANGES) { let e = 1e9; for (let a = 1; a < pts.length; a++) e = Math.min(e, seg(wx, wz, pts[a - 1], pts[a])); const t = 1 - e / wide; if (t > 0) m = Math.max(m, amp * t); } M[k] = m;
  } if (j % 2) yield; }
}
const at = (F, x, z) => { const u = (x - BOX[0]) / G, v = (z - BOX[1]) / G, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * NX + i; return lerp(lerp(F[k], F[k + 1], a), lerp(F[k + NX], F[k + NX + 1], a), b); };
/* no wavering where one can check it: the inlet and the river mouth north of Portclare, Portclare, and Redmouth's bay: [x, z, metres round it] */
const TRUE = [[700, -2480, 420], [1300, -2500, 480], [1750, -1480, 260], [520, 380, 520]];
const steady = (x, z) => { let k = 1; for (const [a, b, r] of TRUE) k = Math.min(k, smooth(r, r + 220, Math.hypot(x - a, z - b))); return k; };
/* the height the chart gives a place in `BOX`, under 0 where it is sea. `rough(x, z)`: the sea's own copy of the land, asked a little to one side or the other, as a pen wavers: some of its shore is cut straight */
export function homeAt(x, z, rough) {
  const w = east(x, z), q = w > 0 ? 130 * steady(x, z) : 0, real = w > 0 ? rough(x + fbm(x * 0.0047, z * 0.0047, 3, 71) * q, z + fbm(x * 0.0047 + 19, z * 0.0047, 3, 73) * q) : 0, d = w < 1 ? at(D, x, z) + fbm(x * 0.0042, z * 0.0042, 4, 61) * 150 : 0, f = lerp(d, clamp(real * 6, -160, 160), w); if (f <= 0) return -20;
  const low = lerp(3 + 26 * smooth(0, 260, d), 18, w) + 16 * Math.max(0, fbm(x * 0.0026, z * 0.0026, 3, 23)), m = at(M, x, z); if (m <= 0.01) return low;
  /* a ridge is broken into peaks, and its flanks into spurs */
  const r = 1 - Math.min(1, Math.abs(fbm(x * 0.0034, z * 0.0034, 3, 41)) * 3.2), s = 1 - Math.min(1, Math.abs(fbm(x * 0.0085 + 7, z * 0.0085, 2, 43)) * 3); return low + 560 * Math.pow(m, 1.25) * (0.42 + 0.4 * r + 0.18 * s) * smooth(0, 120, f);
}
