/* The south court laid out (Session 3763): where each thing in it stands, for whoever builds it (coast-southcourt.js) and for
   whoever sits in it (coast-folk-plan.js). Numbers only */
export const Y = 36.07;
export const GROVE = [[427.5, 37], [433.4, 37], [456.1, 53.4], [456.5, 60.5], [412, 60.5], [415.5, 50]];
/* the planes: x, z, how big, and whether there is a seat round it */
export const PLANES = [[431, 43, 1, 1], [422.6, 47.6, 0.9], [439.4, 48.6, 0.94], [429.6, 52.2, 1.04, 1], [418.4, 55.6, 0.86], [438.6, 58, 0.9], [448.6, 56.2, 1, 1], [398.6, 45.2, 0.9], [398.4, 56, 0.96, 1], [459.6, 32.4, 0.98, 1]];
/* along the edge of the way to the east lane, their fronts to it */
const FRONT = 2.514, along = (t, o) => [430 + 0.81 * t - 0.587 * o, 28 + 0.587 * t + 0.81 * o];
export const STALLS = [[...along(14, 4.3), FRONT], [...along(20.6, 4.3), FRONT], [...along(27.2, 4.3), FRONT], [...along(33.8, 4.3), FRONT]];
export const TROUGH = { x: 405.4, z: 47.4 };
export const BENCHES = [[434.4, 53.2 - 3.4, 0.05], [423.4, 57.6, 0.4], [467.2, 38.6, Math.PI / 2], [467.8, 45.4, Math.PI / 2], [396.4, 50.6, Math.PI / 2]];

/* what goes on in it through the day (Session 3786). The stand that sells hot food, its front to the gate; the line the washing hangs on, between two of the
   planes; the brazier the night's last sit by; where the piper stands and how wide the ring round him is; the tree the children run round; the ground
   the pigeons keep to by day and from five; and the strip for bowls, whose throws go from u -3.4 up it */
export const STAND = { x: 425.4, z: 42.4 };
export const LINE = { a: [419.5, 55.27], b: [427.6, 52.81], y: 2.2, n: 9 };
export const BRAZIER = { x: 434.8, z: 46.9 };
export const RING = { x: 430.5, z: 36, r: 3.5, piper: [430.5, 39.5] };
export const CHASE = { x: PLANES[1][0], z: PLANES[1][1], r: 2.4 };
export const PIGEONS = [[430.6, 34.6], [447.4, 32.6]];
export const BOWLS = { x: 443.6, z: 52.9, yaw: -0.63 };
export const strip = (u, v) => { const { x, z, yaw: t } = BOWLS; return [x + u * Math.cos(t) + v * Math.sin(t), z - u * Math.sin(t) + v * Math.cos(t)]; };
/* paper lanterns on cords: from the plane in the middle to two lamp posts, and to the next tree */
export const CORDS = [[[430.8, 42.7, 3.7], [421.4, 34.6, 3.6]], [[431.2, 42.7, 3.7], [444, 28.4, 3.6]], [[431.3, 43.2, 3.6], [439.2, 48.4, 3.5]], [[439.7, 48.8, 3.5], [448.3, 56, 3.5]]];
