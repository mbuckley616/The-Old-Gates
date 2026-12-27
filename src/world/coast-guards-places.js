/* Where the Gilded Coast's guards stand (Session 3737): numbers and nothing else. A man: [his id, x, z, the way he faces, by day, by
   night ('t': with a lantern)]; a post's `y`, about how high it is; `kind`, what he wears (coast-guards-kit.js); `hold`, one who does not
   leave his place for a fight */
import { GATE as PORT } from './coast-portclare-plan.js';
const S = Math.PI, N = 0, W = Math.PI / 2, X0 = 430, GATE_Z = -353, QUAY = [345, -315.5];
const post = (id, kind, y, men, o) => ({ id, kind, y, men, ...o });
const port = (a, b) => [PORT.x + PORT.d[0] * a + PORT.n[0] * b, PORT.z + PORT.d[1] * a + PORT.n[1] * b], out = Math.atan2(PORT.d[0], PORT.d[1]);
const LIP = { x: -688, z: -420, yaw: 2.55, y: 0 }, lip = (a, b) => [LIP.x + a * Math.cos(LIP.yaw) + b * Math.sin(LIP.yaw), LIP.z - a * Math.sin(LIP.yaw) + b * Math.cos(LIP.yaw)];   /* (`PLAN.gate`, coast-plan.js) */
const WATCH = [
  post('arch', 'palace', 36, [['n', 97.6, -416.6, W, 1, 't'], ['s', 97.6, -403.4, W, 1, 't']]),
  post('court', 'palace', 36, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => ['' + i, X0, GATE_Z, N, 1, 1]), { drill: true, at: [X0, GATE_Z - 33] }),
  post('fountain', 'palace', 36, [['a', X0 + 15.5, -424.5, -2.35, 1, 't'], ['b', X0 - 27.5, -399.5, W, 1, 't']]),   /* (one by the water, one at the Avenue's mouth; Session 3797) */
  post('gate', 'palace', 36, [['w', X0 - 6.1, GATE_Z - 1.6, N, 1, 't'], ['e', X0 + 6.1, GATE_Z - 1.6, N, 1, 't']]),
  post('south', 'palace', 36, [['w', X0 - 6.4, 24.8, S, 1, 't'], ['e', X0 + 6.4, 24.8, S, 1, 't']]),
  post('stair', 'palace', 36, [['w', X0 - 6.5, -474, S, 1, 't'], ['e', X0 + 6.5, -474, S, 1, 't']]),
  post('quay', 'quay', 3, [['w', QUAY[0] - 9.6, QUAY[1], S, 1, 0], ['e', QUAY[0] + 9.6, QUAY[1], S, 1, 't']]),
  post('quay2', 'quay', 3, [['a', 232, -298, S, 1, 't']]),
  /* the gatehouse on the lip, where the road from the country comes in: one on either side of its arch, looking up the road (Session 3815) */
  post('lip', 'palace', LIP.y, [['w', ...lip(-4.7, -5.4), LIP.yaw, 1, 't'], ['e', ...lip(4.7, -5.4), LIP.yaw, 1, 't']]),
  post('port', 'port', 12, [['a', ...port(-9.8, 2.5), out, 1, 1]]),
];
export const zPost = { WATCH, X0, GATE_Z, QUAY };
