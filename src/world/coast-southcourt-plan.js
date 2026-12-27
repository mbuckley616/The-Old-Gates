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
