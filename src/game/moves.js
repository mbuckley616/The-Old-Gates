// The moves. Each is a handful of keys: when, where the hand is, where the blade points, how the body turns and leans.
// Keys: [t, hx,hy,hz, dx,dy,dz, twist, lean, crouch] for a figure 1.8 tall facing -z, sword hand at +x.
const GUARD = [0.3, 1.0, -0.24, -0.18, 0.5, -0.85, 0, 0, 0];
const end = (t) => [t, ...GUARD];
// where the string hand comes down to when a shot is done, and where the bow arm holds the stave out
const rest = (t) => [t, 0.24, 1.02, -0.12, 0, -0.3, -1, -0.2, 0, 0];
// a staff carried: upright at the right side, its butt a hand above the ground
const srest = (t) => [t, 0.3, 1.06, -0.2, 0, 1, -0.2, 0, 0, 0];
const BOW_ARM = [0.09, 1.46, -0.64];

const K = {
  light1: [
    [0.00, 0.42, 1.30, 0.10, 0.35, 0.85, 0.40, -0.35, 0.00, 0.02],
    [0.12, 0.46, 1.60, 0.16, 0.30, 0.60, 0.74, -0.62, -0.04, 0.02],
    [0.19, 0.36, 1.50, -0.36, -0.05, 0.55, -0.83, -0.10, 0.10, 0.05],
    [0.25, 0.02, 1.18, -0.54, -0.62, -0.05, -0.78, 0.35, 0.18, 0.08],
    [0.31, -0.26, 0.92, -0.30, -0.80, -0.45, -0.40, 0.64, 0.20, 0.09],
    [0.44, -0.22, 0.92, -0.22, -0.70, -0.40, -0.30, 0.50, 0.14, 0.06], end(0.6)],
  light2: [
    [0.00, -0.24, 1.05, -0.20, -0.75, 0.20, 0.30, 0.60, 0.05, 0.04],
    [0.11, -0.30, 1.27, -0.08, -0.80, 0.25, 0.55, 0.78, 0.02, 0.04],
    [0.18, -0.12, 1.27, -0.50, -0.55, 0.08, -0.83, 0.30, 0.12, 0.06],
    [0.23, 0.22, 1.25, -0.55, 0.25, 0.02, -0.97, -0.15, 0.15, 0.07],
    [0.29, 0.52, 1.20, -0.22, 0.90, 0.00, -0.40, -0.62, 0.12, 0.06],
    [0.42, 0.50, 1.16, -0.10, 0.85, 0.10, -0.10, -0.50, 0.06, 0.04], end(0.6)],
  light3: [
    [0.00, 0.40, 1.30, 0.00, 0.60, 0.60, 0.20, -0.30, 0.00, 0.02],
    [0.17, 0.28, 1.86, 0.14, 0.10, 0.55, 0.83, -0.25, -0.14, 0.00],
    [0.24, 0.26, 1.80, -0.28, 0.00, 0.80, -0.60, 0.00, 0.05, 0.04],
    [0.29, 0.20, 1.38, -0.56, 0.00, 0.05, -1.00, 0.15, 0.28, 0.10],
    [0.35, 0.14, 0.88, -0.44, 0.00, -0.62, -0.78, 0.22, 0.40, 0.16],
    [0.52, 0.14, 0.86, -0.36, 0.00, -0.60, -0.70, 0.18, 0.30, 0.12], end(0.74)],
  /* a sword's fourth blow (LONGER, below; Session 4077). The third has left the point low before the left foot: from there the blade is drawn on round to the left hip as the
     back foot comes through, and goes up across from under, right over the right shoulder, with the whole turn of the body in it */
  light4: [
    [0.00, 0.10, 0.88, -0.36, -0.20, -0.60, -0.70, 0.30, 0.30, 0.14],
    [0.15, -0.30, 0.90, -0.04, -0.72, -0.30, 0.50, 0.98, 0.20, 0.20],
    [0.24, -0.32, 0.86, 0.02, -0.74, -0.34, 0.56, 1.06, 0.20, 0.22],
    [0.30, -0.10, 0.96, -0.50, -0.50, -0.40, -0.78, 0.50, 0.16, 0.14],
    [0.35, 0.20, 1.30, -0.58, 0.36, 0.14, -0.93, -0.08, 0.04, 0.06],
    [0.41, 0.46, 1.66, -0.26, 0.66, 0.68, -0.30, -0.62, -0.10, 0.02],
    [0.60, 0.46, 1.70, -0.12, 0.60, 0.78, -0.04, -0.68, -0.12, 0.02], end(0.86)],
  heavy: [
    [0.00, 0.44, 1.20, 0.16, 0.70, 0.30, 0.64, -0.60, -0.02, 0.06],
    [0.30, 0.46, 1.27, 0.30, 0.62, 0.22, 0.75, -0.98, -0.04, 0.11],
    [0.38, 0.50, 1.22, -0.26, 0.80, 0.05, -0.60, -0.40, 0.10, 0.12],
    [0.44, 0.12, 1.14, -0.56, -0.10, 0.00, -1.00, 0.20, 0.18, 0.13],
    [0.50, -0.30, 1.08, -0.36, -0.90, -0.05, -0.42, 0.80, 0.20, 0.12],
    [0.56, -0.36, 1.06, -0.06, -0.85, 0.00, 0.50, 1.05, 0.14, 0.10],
    [0.76, -0.30, 1.02, -0.10, -0.80, 0.05, 0.30, 0.80, 0.08, 0.06], end(0.98)],
  thrust: [
    [0.00, 0.34, 1.14, 0.10, 0.00, 0.10, -1.00, -0.50, 0.10, 0.08],
    [0.14, 0.36, 1.18, 0.22, -0.05, 0.05, -1.00, -0.78, 0.12, 0.10],
    [0.21, 0.24, 1.22, -0.50, -0.05, 0.02, -1.00, 0.35, 0.30, 0.14],
    [0.34, 0.22, 1.20, -0.54, -0.05, 0.00, -1.00, 0.40, 0.32, 0.14], end(0.66)],
  /* the sword's answer to a blow turned, a motion of its own (his verdict of 10 Dec 2026: "more distinct ... a bit more
     flair"). It was the thrust, a little slowed. Now the blade is whipped up off the parry to a high guard by the ear,
     the point levelled down at the chest; it is driven down and through, held in to the hilt, and wrenched out and
     flicked clear to the side. The blow lands when the thrust's did (Session 3203) */
  riposte: [
    [0.00, 0.34, 1.20, -0.10, 0.30, 0.90, -0.30, -0.20, 0.00, 0.04],
    [0.09, 0.44, 1.58, 0.14, 0.10, 0.55, -0.80, -0.70, -0.06, 0.05],
    [0.20, 0.42, 1.64, 0.24, -0.06, -0.24, -1.00, -0.95, -0.08, 0.07],
    [0.28, 0.20, 1.34, -0.46, -0.05, -0.26, -1.00, 0.30, 0.34, 0.20],
    [0.32, 0.14, 1.24, -0.64, -0.04, -0.22, -1.00, 0.58, 0.44, 0.24],
    [0.46, 0.14, 1.22, -0.66, -0.04, -0.20, -1.00, 0.62, 0.46, 0.25],
    [0.58, 0.50, 1.12, -0.12, 0.72, -0.30, -0.55, -0.28, 0.12, 0.12],
    [0.66, 0.56, 1.06, -0.04, 0.80, -0.36, -0.40, -0.34, 0.06, 0.08], end(0.8)],
  /* The other four hands' answers, each a motion of its own in the sword's manner (owed from the same verdict, and built
     once he had passed the sword's, 11 Dec): one committed move that could be nothing else, that no ordinary blow of the
     weapon begins or ends as, and that lands when the slowed blow it replaces did. Each was an ordinary blow, slowed.
     The dagger's: dropped low to the hip and coiled, then up under the ribs with the body rising behind it, held in and
     lifting, and torn out to the side */
  shiv: [
    [0.00, 0.30, 1.05, -0.20, -0.10, 0.60, -0.80, -0.10, 0.00, 0.04],
    [0.08, 0.38, 0.80, 0.10, 0.00, 0.30, -0.95, -0.62, 0.10, 0.26],
    [0.17, 0.36, 0.74, 0.16, 0.00, 0.42, -0.91, -0.76, 0.14, 0.30],
    [0.24, 0.16, 1.02, -0.48, 0.00, 0.60, -0.80, 0.28, 0.32, 0.18],
    [0.29, 0.10, 1.28, -0.62, 0.00, 0.72, -0.69, 0.52, 0.36, 0.08],
    [0.44, 0.10, 1.36, -0.62, 0.00, 0.78, -0.63, 0.56, 0.32, 0.02],
    [0.54, 0.50, 1.12, -0.18, 0.80, -0.20, -0.56, -0.26, 0.10, 0.10],
    [0.62, 0.54, 1.04, -0.08, 0.84, -0.30, -0.44, -0.32, 0.06, 0.08], end(0.72)],
  /* The axe's: the head let fall behind and wheeled up over the shoulder in one full turn, brought down through the
     collar with the body dropping under it, held where it has bitten, and wrenched back out */
  brain: [
    [0.00, 0.34, 1.10, -0.16, 0.10, 0.70, -0.70, -0.10, 0.00, 0.04],
    [0.12, 0.54, 0.82, 0.26, 0.25, -0.70, 0.66, -0.60, 0.06, 0.12],
    [0.24, 0.46, 1.70, 0.34, 0.10, 0.55, 0.83, -0.80, -0.12, 0.04],
    [0.34, 0.30, 1.92, -0.06, 0.00, 0.94, -0.34, -0.30, -0.04, 0.02],
    [0.41, 0.18, 1.34, -0.64, 0.00, -0.24, -0.97, 0.20, 0.30, 0.16],
    [0.47, 0.14, 0.98, -0.62, 0.00, -0.55, -0.83, 0.30, 0.44, 0.24],
    [0.60, 0.14, 0.95, -0.60, 0.00, -0.58, -0.81, 0.32, 0.46, 0.26],
    [0.72, 0.42, 1.30, -0.06, 0.40, 0.70, 0.59, -0.40, -0.06, 0.08],
    [0.82, 0.44, 1.36, 0.00, 0.45, 0.76, 0.47, -0.46, -0.08, 0.06], end(0.92)],
  /* The mace's: carried up and once round over the head, then flat through the temple from the right, and on round
     with the whole body until it is over the left shoulder */
  upend: [
    [0.00, 0.34, 1.10, -0.16, 0.10, 0.70, -0.70, -0.10, 0.00, 0.04],
    [0.10, 0.30, 1.78, -0.10, -0.60, 0.50, -0.62, 0.20, -0.04, 0.02],
    [0.20, 0.20, 1.92, 0.10, -0.30, 0.30, 0.90, -0.20, -0.08, 0.02],
    [0.29, 0.50, 1.78, 0.26, 0.80, 0.20, 0.57, -0.90, -0.06, 0.06],
    [0.355, 0.62, 1.60, -0.16, 0.97, 0.00, -0.24, -0.50, 0.08, 0.08],
    [0.415, 0.18, 1.52, -0.64, 0.05, -0.04, -1.00, 0.24, 0.22, 0.10],
    [0.485, -0.38, 1.44, -0.38, -0.92, -0.06, -0.38, 0.90, 0.24, 0.10],
    [0.565, -0.46, 1.36, 0.02, -0.80, -0.10, 0.59, 1.20, 0.16, 0.10],
    [0.76, -0.36, 1.20, -0.06, -0.78, 0.00, 0.40, 0.86, 0.08, 0.06], end(0.92)],
  /* The two-hander's: the point dropped low behind the left hip and the body wound after it, then up and across
     through the neck from under, and carried on to stand high over the right shoulder. No blow of it rises but this */
  behead: [
    [0.00, 0.26, 1.06, -0.26, -0.10, 0.80, -0.60, 0.00, 0.00, 0.03],
    [0.14, -0.20, 1.00, -0.04, -0.60, -0.30, 0.20, 0.50, 0.04, 0.10],
    [0.28, -0.36, 0.84, 0.22, -0.50, -0.62, 0.60, 1.05, 0.06, 0.20],
    [0.37, -0.34, 0.86, 0.20, -0.52, -0.60, 0.61, 1.10, 0.06, 0.22],
    [0.44, -0.20, 1.00, -0.44, -0.70, -0.30, -0.65, 0.50, 0.16, 0.18],
    [0.49, 0.10, 1.28, -0.64, 0.05, 0.16, -0.99, -0.05, 0.22, 0.10],
    [0.55, 0.44, 1.62, -0.38, 0.78, 0.50, -0.38, -0.60, 0.10, 0.02],
    [0.63, 0.50, 1.86, 0.02, 0.60, 0.74, 0.30, -0.95, -0.06, 0.00],
    [0.84, 0.46, 1.80, 0.00, 0.55, 0.78, 0.30, -0.80, -0.04, 0.02], end(1.1)],
  drink: [[0, 0.32, 0.98, -0.16, 0.2, 0.2, -0.95, 0, -0.04, 0], [0.95, 0.32, 0.98, -0.16, 0.2, 0.2, -0.95, 0, -0.1, 0], end(1.1)],
  cast: [[0, 0.3, 0.96, 0.0, 0.3, 0.1, -0.95, -0.35, 0.0, 0.04], [0.26, 0.3, 0.96, 0.05, 0.3, 0.1, -0.95, -0.5, 0.0, 0.05], [0.36, 0.3, 0.98, -0.16, 0.2, 0.2, -0.95, 0.35, 0.14, 0.06], end(0.62)],
  // the bow: the keys are the hand on the string. It starts at the stave, comes back to the jaw, and springs off
  snap: [
    [0.00, 0.10, 1.44, -0.44, -0.1, 0.0, -1.0, -0.60, 0.00, 0.02],
    [0.20, 0.12, 1.48, -0.22, -0.1, 0.0, -1.0, -0.85, -0.01, 0.03],
    [0.26, 0.12, 1.48, -0.22, -0.1, 0.0, -1.0, -0.85, -0.01, 0.03],
    [0.34, 0.17, 1.47, -0.12, -0.1, 0.1, -1.0, -0.75, -0.01, 0.03], rest(0.54)],
  draw: [
    [0.00, 0.10, 1.44, -0.44, -0.1, 0.0, -1.0, -0.60, 0.00, 0.02],
    [0.40, 0.12, 1.50, -0.02, -0.1, 0.0, -1.0, -1.00, -0.03, 0.04],
    [0.48, 0.12, 1.50, -0.02, -0.1, 0.0, -1.0, -1.00, -0.03, 0.04],
    [0.58, 0.19, 1.49, 0.08, -0.1, 0.1, -1.0, -0.90, -0.03, 0.04], rest(0.9)],
  // the staff: the head is put at the mark like a spear's point, the left hand before the right; a gathered cast is
  // raised over the head first and brought down
  dart: [
    [0.00, 0.30, 1.06, -0.20, 0.00, 1.00, -0.20, 0.00, 0.00, 0.02],
    [0.11, 0.27, 1.16, -0.10, -0.06, 0.80, -0.55, -0.20, -0.02, 0.03],
    [0.20, 0.24, 1.20, -0.22, -0.12, 0.22, -0.97, -0.45, 0.06, 0.05],
    [0.32, 0.24, 1.20, -0.26, -0.12, 0.20, -0.97, -0.48, 0.07, 0.05], srest(0.52)],
  // the second and third darts of a run, as the sword has three cuts: the head swept across from the left, then brought
  // down from over the shoulder. Each ends with the head on its mark at the moment the dart leaves
  dart2: [
    [0.00, 0.24, 1.20, -0.24, -0.12, 0.22, -0.97, -0.45, 0.06, 0.05],
    [0.10, 0.08, 1.24, -0.18, -0.80, 0.42, -0.42, 0.30, 0.02, 0.04],
    [0.20, 0.27, 1.18, -0.30, 0.10, 0.18, -0.98, -0.32, 0.08, 0.05],
    [0.32, 0.29, 1.16, -0.32, 0.14, 0.16, -0.98, -0.38, 0.09, 0.05], srest(0.52)],
  dart3: [
    [0.00, 0.29, 1.16, -0.32, 0.14, 0.16, -0.98, -0.38, 0.09, 0.05],
    [0.13, 0.22, 1.52, -0.04, -0.05, 0.95, 0.30, -0.08, -0.10, 0.00],
    [0.23, 0.22, 1.26, -0.36, -0.06, 0.08, -0.99, -0.36, 0.18, 0.09],
    [0.37, 0.22, 1.20, -0.38, -0.06, 0.04, -0.99, -0.42, 0.20, 0.10], srest(0.6)],
  // gathered, the head goes out and round as it is raised, and kicks up after the burst has left it
  gather: [
    [0.00, 0.30, 1.06, -0.20, 0.00, 1.00, -0.20, 0.00, 0.00, 0.02],
    [0.18, 0.38, 1.12, -0.28, 0.50, 0.78, -0.36, -0.28, 0.02, 0.04],
    [0.38, 0.20, 1.25, -0.20, -0.25, 1.00, 0.10, -0.15, -0.05, 0.04],
    [0.44, 0.20, 1.25, -0.20, -0.25, 1.00, 0.10, -0.15, -0.05, 0.04],
    [0.52, 0.24, 1.22, -0.34, -0.12, 0.20, -0.97, -0.45, 0.14, 0.07],
    [0.66, 0.24, 1.24, -0.28, -0.10, 0.52, -0.85, -0.40, 0.06, 0.05], srest(0.95)],
  // the wand: one hand, and all wrist. The tip is cocked back and flicked onto the mark; the second of a run comes
  // across from the left shoulder, and the third turns once over the head and comes down
  // a dagger (1.5, Session 3180): short, so every cut is thrown from close and the arm is back at once. A stab from the
  // ribs, a cut across from the left shoulder, then a low drive up and in
  stab: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.07, 0.38, 1.16, 0.08, 0.00, 0.10, -1.00, -0.32, -0.02, 0.04],
    [0.13, 0.20, 1.26, -0.50, 0.00, 0.04, -1.00, 0.34, 0.10, 0.06],
    [0.20, 0.20, 1.25, -0.53, 0.00, 0.02, -1.00, 0.38, 0.12, 0.06], end(0.42)],
  slit: [
    [0.00, 0.20, 1.25, -0.53, 0.00, 0.02, -1.00, 0.38, 0.12, 0.06],
    [0.07, -0.24, 1.38, -0.28, -0.80, 0.10, -0.60, 0.55, 0.06, 0.05],
    [0.12, 0.04, 1.37, -0.58, -0.30, 0.05, -0.95, 0.12, 0.10, 0.06],
    [0.18, 0.42, 1.32, -0.42, 0.75, 0.00, -0.66, -0.30, 0.08, 0.05],
    [0.24, 0.44, 1.28, -0.30, 0.80, 0.00, -0.60, -0.34, 0.06, 0.04], end(0.42)],
  /* its blow off a jump (Session 4077). It was the low drive up from the hip, with nothing of a fall in it: the knife goes up over the head, point ahead, and is
     brought down to the hilt with the body behind it */
  plunge: [
    [0.00, 0.34, 1.20, -0.16, 0.00, 0.60, -0.80, -0.10, 0.00, 0.04],
    [0.07, 0.26, 1.90, 0.10, 0.02, 0.42, -0.90, -0.34, -0.20, 0.02],
    [0.12, 0.24, 1.90, -0.06, 0.00, 0.10, -1.00, -0.24, -0.08, 0.04],
    [0.17, 0.18, 1.50, -0.54, 0.00, -0.50, -0.87, 0.14, 0.24, 0.14],
    [0.23, 0.14, 0.94, -0.60, 0.00, -0.80, -0.60, 0.26, 0.46, 0.28],
    [0.40, 0.14, 0.92, -0.58, 0.00, -0.80, -0.60, 0.26, 0.42, 0.26], end(0.68)],
  gut: [
    [0.00, 0.44, 1.28, -0.30, 0.80, 0.00, -0.60, -0.34, 0.06, 0.04],
    [0.10, 0.38, 0.86, 0.05, 0.10, 0.30, -0.95, -0.45, 0.04, 0.14],
    [0.18, 0.16, 1.16, -0.62, 0.00, 0.45, -0.89, 0.36, 0.18, 0.10],
    [0.27, 0.16, 1.22, -0.64, 0.00, 0.50, -0.87, 0.40, 0.20, 0.08], end(0.54)],
  /* its held blow: a coil, then in behind the point, the whole body after it */
  pounce: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.14, 0.42, 1.10, 0.16, 0.10, 0.20, -0.97, -0.50, -0.06, 0.16],
    [0.24, 0.40, 1.12, 0.14, 0.05, 0.12, -0.99, -0.52, -0.04, 0.18],
    [0.33, 0.14, 1.28, -0.66, 0.00, 0.00, -1.00, 0.46, 0.24, 0.10],
    [0.44, 0.14, 1.27, -0.68, 0.00, -0.02, -1.00, 0.50, 0.24, 0.10], end(0.74)],
  // an axe or a mace (1.5, Session 3181): the weight is at the far end, so every blow is raised first and comes down late.
  // A chop from the right shoulder, a backhand across, then the whole arm over the head; held, it is wound round the body
  chop: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.20, 0.44, 1.66, 0.22, 0.20, 0.70, 0.68, -0.60, -0.06, 0.02],
    [0.28, 0.36, 1.62, -0.30, 0.00, 0.80, -0.60, -0.20, 0.08, 0.05],
    [0.35, 0.10, 1.10, -0.60, -0.20, -0.35, -0.92, 0.32, 0.22, 0.10],
    [0.42, -0.10, 0.80, -0.42, -0.35, -0.70, -0.62, 0.50, 0.26, 0.12],
    [0.56, -0.08, 0.82, -0.36, -0.30, -0.62, -0.60, 0.42, 0.18, 0.08], end(0.76)],
  hack: [
    [0.00, -0.10, 0.80, -0.42, -0.35, -0.70, -0.62, 0.50, 0.26, 0.12],
    [0.16, -0.34, 1.20, -0.08, -0.85, 0.30, 0.42, 0.78, 0.06, 0.06],
    [0.26, -0.20, 1.24, -0.52, -0.62, 0.10, -0.78, 0.40, 0.10, 0.08],
    [0.33, 0.20, 1.22, -0.62, 0.30, 0.02, -0.95, -0.10, 0.14, 0.09],
    [0.40, 0.50, 1.16, -0.36, 0.85, -0.05, -0.50, -0.50, 0.12, 0.08],
    [0.54, 0.48, 1.14, -0.28, 0.80, 0.00, -0.42, -0.42, 0.08, 0.06], end(0.76)],
  fell: [
    [0.00, 0.48, 1.14, -0.28, 0.80, 0.00, -0.42, -0.42, 0.08, 0.06],
    [0.24, 0.30, 1.78, 0.24, 0.00, 0.62, 0.78, -0.30, -0.12, 0.00],
    [0.33, 0.28, 1.74, -0.20, 0.00, 0.95, -0.30, -0.10, 0.04, 0.04],
    [0.40, 0.22, 1.20, -0.66, 0.00, -0.20, -0.98, 0.18, 0.26, 0.14],
    [0.47, 0.20, 0.74, -0.52, 0.00, -0.75, -0.66, 0.26, 0.34, 0.20],
    [0.64, 0.20, 0.78, -0.46, 0.00, -0.66, -0.70, 0.20, 0.24, 0.14], end(0.9)],
  /* off a jump, the axe's, the mace's and the hammer's (his note, 29 Dec 2026: "Jump attack with the hammer is off. It should start from up high and come down
     hard, like with the sword"; Session 4077). The mace's was its third blow's keys, and that one comes up from under. The head goes up and back over the crown with the
     chest opened under it, and is held there as you fall; then over and down with the whole body, and into the ground where it meets nobody */
  topple: [
    [0.00, 0.40, 1.30, 0.00, 0.40, 0.72, 0.30, -0.24, 0.00, 0.02],
    [0.15, 0.28, 1.88, 0.18, 0.06, 0.56, 0.83, -0.24, -0.20, 0.00],
    [0.28, 0.26, 1.93, 0.18, 0.02, 0.40, 0.92, -0.22, -0.28, 0.00],
    [0.35, 0.25, 1.92, -0.12, 0.00, 0.98, -0.10, -0.08, -0.04, 0.03],
    [0.405, 0.20, 1.46, -0.62, 0.00, 0.10, -1.00, 0.10, 0.30, 0.14],
    [0.46, 0.17, 0.80, -0.60, 0.00, -0.68, -0.73, 0.20, 0.52, 0.32],
    [0.52, 0.16, 0.60, -0.54, 0.00, -0.78, -0.62, 0.22, 0.58, 0.40],
    [0.74, 0.17, 0.64, -0.50, 0.00, -0.74, -0.67, 0.20, 0.50, 0.34], end(1.04)],
  /* on the run, from the right shoulder down across: it was the sword's thrust, which put an axe's top to what it met (Session 4019) */
  hew: [
    [0.00, 0.34, 1.14, 0.10, 0.10, 0.60, 0.50, -0.30, 0.10, 0.08],
    [0.14, 0.50, 1.56, 0.22, 0.40, 0.60, 0.69, -0.70, 0.00, 0.06],
    [0.22, 0.50, 1.44, -0.22, 0.62, 0.46, -0.64, -0.30, 0.14, 0.08],
    [0.29, 0.14, 1.14, -0.64, -0.10, -0.08, -0.99, 0.30, 0.30, 0.13],
    [0.36, -0.22, 0.94, -0.42, -0.72, -0.44, -0.54, 0.62, 0.34, 0.16],
    [0.50, -0.20, 0.94, -0.34, -0.64, -0.40, -0.52, 0.50, 0.24, 0.10], end(0.74)],
  cleave: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.30, 0.46, 1.32, 0.30, 0.55, 0.45, 0.70, -1.00, -0.04, 0.12],
    [0.40, 0.46, 1.32, 0.30, 0.55, 0.45, 0.70, -1.04, -0.04, 0.13],
    [0.48, 0.52, 1.24, -0.30, 0.85, 0.00, -0.52, -0.40, 0.12, 0.14],
    [0.55, 0.10, 1.16, -0.62, -0.10, -0.02, -1.00, 0.30, 0.20, 0.14],
    [0.62, -0.36, 1.10, -0.36, -0.92, -0.04, -0.40, 0.90, 0.22, 0.13],
    [0.70, -0.40, 1.06, -0.02, -0.80, 0.00, 0.58, 1.12, 0.14, 0.10],
    [0.92, -0.32, 1.02, -0.08, -0.78, 0.05, 0.34, 0.84, 0.08, 0.06], end(1.14)],
  // a mace (Session 3189, his note of 9 Dec: "maces and axes should be swung differently"). An axe is raised and comes down;
  // a mace goes round. A flat blow from the right at the ribs, a backhand that rises from the left hip to the shoulder,
  // then the head dropped behind and brought up from under. Held, it is raised over the head and comes down to the
  // ground. The times are the axe's, key for key, so the two are one weight and one pace
  clout: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.20, 0.58, 1.12, 0.24, 0.72, 0.12, 0.68, -0.85, -0.02, 0.08],
    [0.28, 0.62, 1.06, -0.14, 0.97, -0.05, -0.24, -0.45, 0.06, 0.10],
    [0.35, 0.20, 1.00, -0.62, 0.05, -0.12, -0.99, 0.22, 0.18, 0.12],
    [0.42, -0.34, 0.98, -0.38, -0.90, -0.12, -0.42, 0.74, 0.20, 0.12],
    [0.56, -0.32, 0.98, -0.26, -0.84, -0.08, -0.30, 0.62, 0.12, 0.08], end(0.76)],
  swat: [
    [0.00, -0.34, 0.98, -0.38, -0.90, -0.12, -0.42, 0.74, 0.20, 0.12],
    [0.16, -0.36, 0.86, -0.06, -0.80, -0.30, 0.50, 0.85, 0.08, 0.12],
    [0.26, -0.22, 0.94, -0.50, -0.60, -0.22, -0.77, 0.42, 0.12, 0.12],
    [0.33, 0.18, 1.16, -0.62, 0.28, 0.20, -0.94, -0.08, 0.12, 0.08],
    [0.40, 0.50, 1.42, -0.34, 0.80, 0.42, -0.42, -0.50, 0.06, 0.04],
    [0.54, 0.50, 1.46, -0.22, 0.74, 0.55, -0.30, -0.44, 0.04, 0.04], end(0.76)],
  heave: [
    [0.00, 0.50, 1.46, -0.22, 0.74, 0.55, -0.30, -0.44, 0.04, 0.04],
    [0.14, 0.50, 1.40, 0.16, 0.40, 0.50, 0.77, -0.60, -0.04, 0.06],
    [0.26, 0.42, 0.92, 0.24, 0.15, -0.70, 0.70, -0.66, 0.02, 0.14],
    [0.34, 0.34, 0.78, -0.22, 0.00, -0.62, -0.78, -0.30, 0.16, 0.18],
    [0.41, 0.22, 1.06, -0.62, 0.00, 0.10, -1.00, 0.16, 0.14, 0.12],
    [0.48, 0.16, 1.52, -0.54, 0.00, 0.78, -0.63, 0.30, 0.00, 0.04],
    [0.64, 0.18, 1.50, -0.42, 0.05, 0.84, -0.54, 0.24, 0.00, 0.03], end(0.9)],
  smash: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.30, 0.30, 1.88, 0.24, 0.05, 0.45, 0.89, -0.24, -0.16, 0.02],
    [0.40, 0.30, 1.90, 0.26, 0.05, 0.42, 0.91, -0.26, -0.18, 0.02],
    [0.48, 0.28, 1.86, -0.24, 0.00, 0.90, -0.44, -0.06, 0.04, 0.06],
    [0.55, 0.22, 1.36, -0.66, 0.00, 0.00, -1.00, 0.14, 0.28, 0.14],
    [0.62, 0.18, 0.74, -0.58, 0.00, -0.72, -0.69, 0.22, 0.44, 0.26],
    [0.70, 0.18, 0.62, -0.50, 0.00, -0.80, -0.60, 0.24, 0.48, 0.30],
    [0.92, 0.20, 0.70, -0.42, 0.00, -0.74, -0.67, 0.18, 0.34, 0.20], end(1.14)],
  /* on the run it comes over the top */
  batter: [
    [0.00, 0.34, 1.14, 0.10, 0.10, 0.60, 0.50, -0.30, 0.10, 0.08],
    [0.15, 0.34, 1.74, 0.20, 0.06, 0.55, 0.83, -0.40, 0.04, 0.06],
    [0.23, 0.30, 1.70, -0.26, 0.00, 0.88, -0.48, -0.10, 0.18, 0.08],
    [0.30, 0.22, 1.18, -0.64, 0.00, -0.12, -0.99, 0.22, 0.34, 0.14],
    [0.37, 0.16, 0.76, -0.50, 0.00, -0.74, -0.67, 0.32, 0.40, 0.20],
    [0.50, 0.16, 0.80, -0.42, 0.00, -0.66, -0.75, 0.26, 0.30, 0.14], end(0.74)],
  // a two-hander (1.5, Session 3182): both hands on a long grip. A sweep from the right shoulder, the same back again, then
  // over the crown and down; held, it is wound far round and let go through everything before you
  mow: [
    [0.00, 0.26, 1.02, -0.30, -0.10, 0.80, -0.60, 0.00, 0.00, 0.03],
    [0.26, 0.50, 1.36, 0.26, 0.62, 0.50, 0.60, -0.95, -0.04, 0.08],
    [0.36, 0.52, 1.30, -0.26, 0.86, 0.08, -0.50, -0.45, 0.08, 0.10],
    [0.43, 0.14, 1.20, -0.60, -0.06, 0.00, -1.00, 0.20, 0.16, 0.12],
    [0.50, -0.30, 1.12, -0.40, -0.90, -0.04, -0.44, 0.78, 0.18, 0.11],
    [0.58, -0.40, 1.08, -0.08, -0.86, 0.00, 0.50, 1.02, 0.12, 0.09],
    [0.76, -0.34, 1.04, -0.12, -0.80, 0.06, 0.34, 0.80, 0.06, 0.06], end(1.0)],
  mowback: [
    [0.00, -0.34, 1.04, -0.12, -0.80, 0.06, 0.34, 0.80, 0.06, 0.06],
    [0.22, -0.42, 1.24, 0.16, -0.72, 0.30, 0.62, 1.05, 0.00, 0.08],
    [0.32, -0.38, 1.22, -0.34, -0.86, 0.06, -0.50, 0.50, 0.10, 0.10],
    [0.39, 0.06, 1.18, -0.62, 0.06, 0.00, -1.00, -0.10, 0.16, 0.12],
    [0.46, 0.48, 1.12, -0.38, 0.90, -0.04, -0.42, -0.66, 0.16, 0.11],
    [0.54, 0.54, 1.08, -0.04, 0.84, 0.00, 0.54, -0.90, 0.10, 0.09],
    [0.72, 0.46, 1.04, -0.10, 0.78, 0.06, 0.36, -0.70, 0.06, 0.06], end(1.0)],
  crown: [
    [0.00, 0.46, 1.04, -0.10, 0.78, 0.06, 0.36, -0.70, 0.06, 0.06],
    [0.30, 0.14, 1.82, 0.22, 0.00, 0.60, 0.80, -0.10, -0.14, 0.00],
    [0.40, 0.12, 1.80, -0.18, 0.00, 0.96, -0.28, 0.00, 0.02, 0.04],
    [0.47, 0.10, 1.24, -0.66, 0.00, -0.16, -0.99, 0.06, 0.28, 0.16],
    [0.54, 0.08, 0.70, -0.54, 0.00, -0.70, -0.71, 0.08, 0.38, 0.24],
    [0.74, 0.08, 0.74, -0.48, 0.00, -0.62, -0.74, 0.06, 0.26, 0.16], end(1.08)],
  reap: [
    [0.00, 0.26, 1.02, -0.30, -0.10, 0.80, -0.60, 0.00, 0.00, 0.03],
    [0.36, 0.42, 1.34, 0.30, 0.46, 0.52, 0.72, -1.10, -0.04, 0.14],
    [0.46, 0.42, 1.34, 0.30, 0.46, 0.52, 0.72, -1.14, -0.04, 0.15],
    [0.55, 0.54, 1.18, -0.28, 0.88, 0.00, -0.48, -0.44, 0.12, 0.16],
    [0.62, 0.10, 1.10, -0.64, -0.08, -0.02, -1.00, 0.30, 0.22, 0.16],
    [0.69, -0.38, 1.04, -0.38, -0.92, -0.04, -0.38, 0.95, 0.24, 0.15],
    [0.77, -0.46, 1.00, 0.04, -0.78, 0.00, 0.62, 1.25, 0.16, 0.12],
    [1.00, -0.36, 1.00, -0.06, -0.76, 0.06, 0.38, 0.90, 0.08, 0.07], end(1.26)],
  flick: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.07, 0.30, 1.30, -0.16, -0.10, 0.95, 0.25, -0.18, -0.02, 0.02],
    [0.15, 0.24, 1.38, -0.50, -0.08, 0.06, -1.00, 0.22, 0.06, 0.04],
    [0.25, 0.24, 1.37, -0.52, -0.08, 0.02, -1.00, 0.26, 0.07, 0.04], end(0.44)],
  flick2: [
    [0.00, 0.24, 1.37, -0.52, -0.08, 0.02, -1.00, 0.26, 0.07, 0.04],
    [0.07, -0.06, 1.36, -0.30, -0.85, 0.30, -0.40, 0.42, 0.02, 0.03],
    [0.15, 0.27, 1.36, -0.50, 0.06, 0.04, -1.00, -0.10, 0.06, 0.04],
    [0.25, 0.28, 1.35, -0.52, 0.08, 0.02, -1.00, -0.14, 0.07, 0.04], end(0.44)],
  flick3: [
    [0.00, 0.28, 1.35, -0.52, 0.08, 0.02, -1.00, -0.14, 0.07, 0.04],
    [0.08, 0.34, 1.62, -0.18, 0.45, 0.85, 0.20, -0.25, -0.06, 0.00],
    [0.13, 0.20, 1.70, -0.20, -0.40, 0.90, 0.10, -0.10, -0.06, 0.00],
    [0.19, 0.24, 1.40, -0.50, -0.06, 0.02, -1.00, 0.24, 0.12, 0.06],
    [0.30, 0.24, 1.38, -0.52, -0.06, 0.00, -1.00, 0.28, 0.13, 0.06], end(0.5)],
  // held, it is drawn back beside the head as a thrown dart is, and put forward with the whole arm
  bolt: [
    [0.00, 0.30, 1.00, -0.24, -0.18, 0.50, -0.85, 0.00, 0.00, 0.02],
    [0.16, 0.36, 1.30, -0.06, 0.30, 0.70, -0.60, -0.40, 0.00, 0.04],
    [0.34, 0.30, 1.56, 0.10, 0.00, 0.30, -0.95, -0.80, -0.05, 0.05],
    [0.40, 0.30, 1.56, 0.10, 0.00, 0.30, -0.95, -0.80, -0.05, 0.05],
    [0.47, 0.22, 1.40, -0.54, -0.06, 0.00, -1.00, 0.40, 0.16, 0.08],
    [0.62, 0.22, 1.42, -0.46, -0.06, 0.30, -0.95, 0.30, 0.08, 0.05], end(0.88)],
  f_shoot: [
    [0.00, 0.10, 1.44, -0.44, -0.1, 0.0, -1.0, -0.60, 0.00, 0.02],
    [0.75, 0.12, 1.50, -0.02, -0.1, 0.0, -1.0, -1.00, -0.03, 0.04],
    [1.08, 0.12, 1.50, -0.02, -0.1, 0.0, -1.0, -1.00, -0.03, 0.04],
    [1.20, 0.19, 1.49, 0.08, -0.1, 0.1, -1.0, -0.90, -0.03, 0.04], rest(1.7)],
  /* the Wraith's throw (1.11): the hand comes out before it, palm up, and the ember kindles there; it is drawn up and
     back beside the hood, held a breath, and flung with the whole long arm. The ember leaves at one second */
  hurl: [
    [0.00, 0.34, 1.00, -0.20, 0.00, -0.60, -0.80, 0.00, 0.00, 0.00],
    [0.36, 0.40, 1.14, -0.36, 0.00, 0.90, -0.40, -0.15, 0.04, 0.00],
    [0.80, 0.46, 1.72, 0.22, 0.20, 0.90, 0.40, -0.85, -0.12, 0.00],
    [0.94, 0.44, 1.76, 0.26, 0.20, 0.85, 0.50, -0.95, -0.14, 0.00],
    [1.03, 0.20, 1.50, -0.62, -0.05, 0.10, -1.00, 0.45, 0.22, 0.04],
    [1.22, 0.10, 1.10, -0.50, -0.05, -0.50, -0.85, 0.55, 0.26, 0.05], end(1.7)],
};
// the same move with its wind-up held longer: what a foe does, so that it can be read
/* A blow from a body far taller than its mark is aimed down at it. The keys are a man's, and a man's thrust is at the
   height of a man's chest: from the Warden, 3 m tall, that is a thrust over your head, which was seen to pass over and
   counted for nothing (his note of 10 Dec 2026). From `from` seconds on the hand comes `drop` lower, the weapon's line
   is tipped `tip` further down, and the body leans and sinks into it; the last key, the return to guard, is left */
function stoop(keys, from, drop, tip, lean = 0, crouch = 0) { return keys.map((q, i) => { if (q[0] < from || i === keys.length - 1) return q; const c = q.slice(); c[2] -= drop; c[5] -= tip; c[8] += lean; c[9] += crouch; return c; }); }
function slow(keys, wind, extra, k = 1) { return keys.map((q) => { const c = q.slice(); c[0] = (q[0] <= wind ? q[0] * (wind + extra) / wind : q[0] + extra) * k; return c; }); }

/* What a staff and a wand run on, in one table for the whole game, the powers' test links with it (his words, 25 Dec 2026: "Let's go
   with stamina for basics, magicka for magic", and 28 Dec: "slower (but still faster than no wand/staff) magic regen"; Session 3927).
   A quick dart and the ward cost stamina, as a swing and a block do, and never magicka; a held cast and a spell cost magicka.
     stam   a dart's stamina          dart   a dart's damage, of a sword's light blow (0.8 while it was paid for in magicka)
     last   the same of the last dart of three, which has a second of rest behind it (END, below; Session 4077)
     held   a held cast's magicka
     back   how many times faster magicka comes back with a staff or a wand in the hand, once `wait` seconds have gone by with none
            spent. It was some seventeen times (20 a second): a healing spell every two seconds, and an empty pool full again after
            three seconds with a staff out of the pack. Everything else that quickens magicka (Will, Fluent, a drink) is over this
   Darts are set against the sword by `node tools/weakness.mjs --part=pace` */
export const MAGE = { stam: 9, dart: 0.6, last: 0.85, held: 14, back: 2.5, wait: 1 };

/* RUSH: the charge. While the held blow of a weapon in one hand is gathered it carries you forward: as far as the first number in metres and no further, at the second a second (a sprint is 7.3), for the third in
   stamina a metre, and no nearer an enemy than the weapon's own distance; let go, it takes its step from there. Held on, the blow falls of itself as the charge ends, and at the latest the fourth number of seconds
   after it was gathered (deep water halves the pace). One row for every such weapon, so that it is learnt once; the two-handers stand still, as they did.
   His notes: "the held power attack with a sword used to charge forward, now it just holds in place" (29 Dec 2026; Session 4120, which gave the sword four metres), and "The charge does not last long enough / cover
   enough ground, and it also only works for the sword. I think I would want this to work for every one-handed melee weapon" (31 Dec; Session 4143). The numbers are first guesses. `rush`, actors/player.js */
export const RUSH = [7, 7.5, 3, 1.6];

export const MOVES = {
  light1: { keys: K.light1, dur: 0.6, hit: [0.17, 0.31], chain: 0.3, stam: 11, dmg: 1.0, post: 1.0, lunge: [0.1, 0.27, 0.9], next: 'light2', sfx: 'swing_light', stop: 0.055, heavyAt: 0.12, light: true },
  light2: { keys: K.light2, dur: 0.6, hit: [0.16, 0.29], chain: 0.29, stam: 11, dmg: 1.05, post: 1.0, lunge: [0.08, 0.25, 0.8], next: 'light3', sfx: 'swing_light', stop: 0.055, heavyAt: 0.11, light: true },
  light3: { keys: K.light3, dur: 0.74, hit: [0.25, 0.36], chain: 0.42, stam: 14, dmg: 2.0, plain: 1.45, post: 1.7, lunge: [0.14, 0.32, 1.1], next: 'light1', sfx: 'swing_heavy', stop: 0.085, heavyAt: 0.16, light: true, third: true },
  light4: { keys: K.light4, dur: 0.86, hit: [0.28, 0.41], chain: 0.48, stam: 16, dmg: 2.2, plain: 1.6, post: 2.2, lunge: [0.12, 0.34, 1.3], next: 'light1', sfx: 'swing_fourth', stop: 0.1, heavyAt: 0.2, light: true },
  heavy: { keys: K.heavy, dur: 0.98, hit: [0.37, 0.55], chain: 0.62, stam: 24, dmg: 2.0, post: 2.6, lunge: [0.32, 0.52, 1.5], next: 'light1', sfx: 'swing_heavy', stop: 0.11, hold: 0.3, rush: RUSH, big: true },
  thrust: { keys: K.thrust, dur: 0.66, hit: [0.18, 0.32], chain: 0.4, stam: 15, dmg: 1.5, post: 1.5, lunge: [0.1, 0.3, 2.6], next: 'light2', sfx: 'swing_light', stop: 0.08 },
  /* `low` is the same answer aimed down, for a foe that stands no higher than your chest (actors/player.js, LOW): the
     sword's passed over a wolf's head as the others did (his "Yes, on green" of 11 Dec 2026). Against a man it is `keys` */
  riposte: { keys: K.riposte, low: stoop(K.riposte, 0.26, 0.26, 0.22, 0.06, 0.06), left: [-0.46, 1.14, 0.2], dur: 0.8, hit: [0.27, 0.42], chain: 0.6, stam: 0, dmg: 3.2, post: 0, lunge: [0.18, 0.38, 1.2], next: 'light1', sfx: 'swing_heavy', stop: 0.16, crit: true, big: true },
  drink: { keys: K.drink, dur: 1.1, left: [-0.04, 1.58, -0.2], noHit: true },
  cast: { keys: K.cast, dur: 0.62, left: [-0.12, 1.42, -0.5], noHit: true, fire: 0.3 },
  // the staff (1.7). `word`: it casts what is cut in the staff, from the staff's head, and `mp` is what that costs as it
  // leaves (game/play.js). A dart is the quick act, and a run of them goes dart, dart2, dart3: three ways of bringing the
  // head round, and one blow. A gathered cast is held like a draw and bursts `burst` metres about where it lands; the
  // answer is that burst with no gathering. All of it is done at a walk, `walk` metres a second, before the cast leaves
  // and after (his note of 9 Dec: "Being anchored to the ground while casting feels odd"; the page's rule is that you
  // cannot cast and outrun, at about two; the two speeds are first guesses, Session 3175)
  dart: { keys: K.dart, dur: 0.52, loose: 0.2, chain: 0.32, walk: 2.2, stam: MAGE.stam, dmg: MAGE.dart, post: 0.7, speed: 30, next: 'dart2', two: true, grip: 0.3, noHit: true, shot: true, word: true, heavyAt: 0.12 },
  dart2: { keys: K.dart2, dur: 0.52, loose: 0.2, chain: 0.32, walk: 2.2, stam: MAGE.stam, dmg: MAGE.dart, post: 0.7, speed: 30, next: 'dart3', two: true, grip: 0.3, noHit: true, shot: true, word: true, heavyAt: 0.12 },
  dart3: { keys: K.dart3, dur: 0.6, loose: 0.23, chain: 0.37, walk: 2.2, stam: MAGE.stam, dmg: MAGE.last, plain: MAGE.dart, post: 0.7, speed: 30, next: 'dart', two: true, grip: 0.3, noHit: true, shot: true, word: true, heavyAt: 0.14 },
  gather: { keys: K.gather, dur: 0.95, hold: 0.42, loose: 0.52, chain: 0.68, walk: 1.9, stam: 0, mp: MAGE.held, dmg: 1.0, post: 1.3, speed: 30, burst: 1.25, next: 'dart', two: true, grip: 0.3, noHit: true, shot: true, word: true, drawn: true, big: true },
  unbound: { keys: K.dart3, dur: 0.6, loose: 0.23, chain: 0.4, walk: 2.2, stam: 0, dmg: 3.2, post: 0, speed: 30, burst: 1.25, next: 'dart', two: true, grip: 0.3, noHit: true, shot: true, word: true, crit: true, big: true },
  // the wand (1.7): the staff's word from one hand, and what differs is the handling, never the harm (his B on #1111):
  // a dart costs and does what the staff's does. It leaves a quarter sooner and flies half as fast again, so in a dart's
  // three seconds half as far again; a run goes flick, flick2, flick3. Held, it is one heavy bolt (`heavy`): the staff's
  // gathered harm in one body, with no burst. Cast at the staff's walk. How much sooner and how fast are first guesses
  // (Session 3178). His note of 16 Dec 2026 ("the wand feels way too powerful. It's very fast and has high damage"): the
  // next flick may begin an eighth sooner than the staff's next dart, where it was a quarter (`chain` 0.28 and 0.33; it was
  // 0.25 and 0.3). It still leaves the hand as soon as it did, so the look of one flick is as it was (Session 3329)
  /* the dagger's: quicker and lighter than the sword's by the blow, and close. By the second it does about a seventh
     less than the sword (his note of 9 Dec, Session 3188: equal harm at that speed was too much; the size is a first
     guess). Its answer is the sword's: a turned blow is paid the same whatever turned it.
     `light` and `third` are what the Blade's perks read (game/play.js): a light blow, and the last of a run of three.
     `told`: how long the button is down before it is a hold and not a tap, where that is not `heavyAt` + 0.03. These
     two land sooner than any tap can be told from a hold, so they wait on the button (actors/player.js); the time is
     the sword's, a first guess */
  stab: { keys: K.stab, dur: 0.42, hit: [0.1, 0.2], chain: 0.21, stam: 7, dmg: 0.64, post: 0.6, lunge: [0.05, 0.18, 0.9], next: 'slit', sfx: 'swing_light', stop: 0.04, heavyAt: 0.09, told: 0.15, light: true },
  slit: { keys: K.slit, dur: 0.42, hit: [0.09, 0.2], chain: 0.21, stam: 7, dmg: 0.64, post: 0.6, lunge: [0.05, 0.16, 0.8], next: 'gut', sfx: 'swing_light', stop: 0.04, heavyAt: 0.08, told: 0.15, light: true },
  gut: { keys: K.gut, dur: 0.54, hit: [0.15, 0.26], chain: 0.3, stam: 9, dmg: 1.35, plain: 0.94, post: 1.0, lunge: [0.1, 0.22, 1.1], next: 'stab', sfx: 'swing_light', stop: 0.06, heavyAt: 0.12, light: true, third: true },
  pounce: { keys: K.pounce, dur: 0.74, hit: [0.29, 0.42], chain: 0.5, stam: 16, dmg: 1.36, post: 1.4, lunge: [0.25, 0.4, 2.6], next: 'stab', sfx: 'swing_heavy', stop: 0.09, hold: 0.22, rush: RUSH, big: true },
  dash: { keys: slow(K.thrust, 0.14, 0, 0.85), dur: 0.56, hit: [0.16, 0.3], chain: 0.34, stam: 10, dmg: 0.94, post: 0.9, lunge: [0.08, 0.28, 3.0], next: 'slit', sfx: 'swing_light', stop: 0.06 },
  shiv: { keys: K.shiv, low: stoop(K.shiv, 0.2, 0.46, 0.5, 0.1, 0.06), left: [-0.16, 1.36, -0.54], dur: 0.72, hit: [0.22, 0.36], chain: 0.5, stam: 0, dmg: 3.2, post: 0, lunge: [0.14, 0.32, 1.4], next: 'stab', sfx: 'swing_heavy', stop: 0.16, crit: true, big: true },
  /* the axe's and the mace's: fewer blows, each of them more, and each harder on a foe's footing. The sword's equal by
     the second. They carry no `light` or `third`: those are the Blade's perks, and this is Blunt's family. The mace's
     six below are the axe's six number for number, with motions of their own (Session 3189) */
  chop: { keys: K.chop, dur: 0.76, hit: [0.3, 0.44], chain: 0.44, stam: 14, dmg: 1.4, post: 1.5, lunge: [0.2, 0.38, 0.9], next: 'hack', sfx: 'swing_heavy', stop: 0.075, heavyAt: 0.16 },
  hack: { keys: K.hack, dur: 0.76, hit: [0.27, 0.42], chain: 0.44, stam: 14, dmg: 1.4, post: 1.5, lunge: [0.16, 0.34, 0.8], next: 'fell', sfx: 'swing_heavy', stop: 0.075, heavyAt: 0.14 },
  fell: { keys: K.fell, dur: 0.9, hit: [0.36, 0.5], chain: 0.56, stam: 18, dmg: 2.6, plain: 2.05, post: 2.4, lunge: [0.26, 0.44, 1.0], next: 'chop', sfx: 'swing_heavy', stop: 0.1, heavyAt: 0.2, big: true },
  cleave: { keys: K.cleave, dur: 1.14, hit: [0.46, 0.66], chain: 0.76, stam: 28, dmg: 2.4, post: 3.6, lunge: [0.4, 0.6, 1.8], next: 'chop', sfx: 'swing_heavy', stop: 0.13, hold: 0.36, rush: RUSH, big: true },
  clout: { keys: K.clout, dur: 0.76, hit: [0.3, 0.44], chain: 0.44, stam: 14, dmg: 1.4, post: 1.5, lunge: [0.2, 0.38, 0.9], next: 'swat', sfx: 'swing_heavy', stop: 0.075, heavyAt: 0.16 },
  swat: { keys: K.swat, dur: 0.76, hit: [0.27, 0.42], chain: 0.44, stam: 14, dmg: 1.4, post: 1.5, lunge: [0.16, 0.34, 0.8], next: 'heave', sfx: 'swing_heavy', stop: 0.075, heavyAt: 0.14 },
  heave: { keys: K.heave, dur: 0.9, hit: [0.36, 0.5], chain: 0.56, stam: 18, dmg: 2.6, plain: 2.05, post: 2.4, lunge: [0.26, 0.44, 1.0], next: 'clout', sfx: 'swing_heavy', stop: 0.1, heavyAt: 0.2, big: true },
  smash: { keys: K.smash, dur: 1.14, hit: [0.46, 0.66], chain: 0.76, stam: 28, dmg: 2.4, post: 3.6, lunge: [0.4, 0.6, 1.8], next: 'clout', sfx: 'swing_heavy', stop: 0.13, hold: 0.36, rush: RUSH, big: true },
  batter: { keys: K.batter, dur: 0.74, hit: [0.23, 0.38], chain: 0.46, stam: 17, dmg: 1.6, post: 2.0, lunge: [0.15, 0.35, 2.4], next: 'swat', sfx: 'swing_heavy', stop: 0.09 },
  upend: { keys: K.upend, low: stoop(K.upend, 0.33, 0.66, 0.16, 0.16, 0.12), left: [-0.14, 1.22, -0.30], dur: 0.92, hit: [0.38, 0.52], chain: 0.62, stam: 0, dmg: 3.2, post: 0, lunge: [0.28, 0.46, 1.2], next: 'clout', sfx: 'swing_heavy', stop: 0.18, crit: true, big: true },
  hew: { keys: K.hew, dur: 0.74, hit: [0.23, 0.38], chain: 0.46, stam: 17, dmg: 1.6, post: 2.0, lunge: [0.15, 0.35, 2.4], next: 'hack', sfx: 'swing_heavy', stop: 0.09 },
  brain: { keys: K.brain, left: [-0.30, 0.84, -0.40], dur: 0.92, hit: [0.38, 0.52], chain: 0.62, stam: 0, dmg: 3.2, post: 0, lunge: [0.28, 0.46, 1.2], next: 'chop', sfx: 'swing_heavy', stop: 0.18, crit: true, big: true },
  /* the two-hander's: the slowest blows and the longest, each of them wide. By the second it does about a fifth more
     than the sword (his B of 9 Dec, Session 3188): with the shield it gives up it buys that, reach, the breadth of the
     cut and what it does to a foe's footing. Its answer is the sword's, as every family's is. The left
     hand is below the right on the grip (`grip` is how far along the blade from the right hand: behind it, here) */
  mow: { keys: K.mow, dur: 1.0, hit: [0.38, 0.56], chain: 0.6, stam: 18, dmg: 2.2, post: 2.0, lunge: [0.28, 0.5, 1.0], next: 'mowback', sfx: 'swing_heavy', stop: 0.09, heavyAt: 0.2, two: true, grip: -0.2, light: true },
  mowback: { keys: K.mowback, dur: 1.0, hit: [0.34, 0.52], chain: 0.58, stam: 18, dmg: 2.2, post: 2.0, lunge: [0.24, 0.46, 0.9], next: 'crown', sfx: 'swing_heavy', stop: 0.09, heavyAt: 0.18, two: true, grip: -0.2, light: true },
  crown: { keys: K.crown, dur: 1.08, hit: [0.43, 0.57], chain: 0.7, stam: 24, dmg: 3.1, post: 3.2, lunge: [0.32, 0.5, 1.1], next: 'mow', sfx: 'swing_heavy', stop: 0.12, heavyAt: 0.24, two: true, grip: -0.2, light: true, third: true, big: true },
  reap: { keys: K.reap, dur: 1.26, hit: [0.53, 0.75], chain: 0.86, stam: 34, dmg: 3.75, post: 4.2, lunge: [0.46, 0.68, 1.4], next: 'mow', sfx: 'swing_heavy', stop: 0.14, hold: 0.42, two: true, grip: -0.2, big: true },
  drive: { keys: slow(K.thrust, 0.14, 0.08), dur: 0.82, hit: [0.26, 0.42], chain: 0.52, stam: 20, dmg: 2.5, post: 2.2, lunge: [0.18, 0.4, 2.8], next: 'mowback', sfx: 'swing_heavy', stop: 0.1, two: true, grip: -0.2 },
  behead: { keys: K.behead, low: stoop(K.behead, 0.42, 0.42, 0.2, 0.1, 0.06), dur: 1.1, hit: [0.45, 0.59], chain: 0.74, stam: 0, dmg: 3.2, post: 0, lunge: [0.34, 0.52, 1.2], next: 'mow', sfx: 'swing_heavy', stop: 0.2, two: true, grip: -0.2, crit: true, big: true },
  flick: { keys: K.flick, dur: 0.44, loose: 0.15, chain: 0.28, walk: 2.2, stam: MAGE.stam, dmg: MAGE.dart, post: 0.7, speed: 45, next: 'flick2', noHit: true, shot: true, word: true, heavyAt: 0.1 },
  flick2: { keys: K.flick2, dur: 0.44, loose: 0.15, chain: 0.28, walk: 2.2, stam: MAGE.stam, dmg: MAGE.dart, post: 0.7, speed: 45, next: 'flick3', noHit: true, shot: true, word: true, heavyAt: 0.1 },
  flick3: { keys: K.flick3, dur: 0.5, loose: 0.19, chain: 0.33, walk: 2.2, stam: MAGE.stam, dmg: MAGE.last, plain: MAGE.dart, post: 0.7, speed: 45, next: 'flick', noHit: true, shot: true, word: true, heavyAt: 0.12 },
  bolt: { keys: K.bolt, dur: 0.88, hold: 0.36, loose: 0.44, chain: 0.6, walk: 1.9, stam: 0, mp: MAGE.held, dmg: 1.0, post: 1.3, speed: 45, heavy: true, next: 'flick', noHit: true, shot: true, word: true, drawn: true, big: true },
  loosed: { keys: K.flick3, dur: 0.5, loose: 0.19, chain: 0.32, walk: 2.2, stam: 0, dmg: 3.2, post: 0, speed: 45, heavy: true, next: 'flick', noHit: true, shot: true, word: true, crit: true, big: true },
  // a foe's shot: the same draw at half the pace, so the arm is seen coming back and the hold at the jaw is the tell
  f_shoot: { keys: K.f_shoot, dur: 1.75, loose: 1.05, dmg: 1.0, post: 1.0, speed: 34, left: BOW_ARM, noHit: true, shot: true, stop: 0.05, tell: 0.75, range: 30, minRange: 5.5 },
  // the bow (1.6). Nothing is swept: an arrow leaves at `loose`, at `speed` metres a second, and is a blow of `dmg`
  // where it lands (game/shots.js). `snap` is half a draw, loosed at once. `draw` is held at `hold` for as long as the
  // button is, at a walk, and gathers in half a second to 2.2 blows' harm and to `full` metres a second: nearly twice a
  // snap's pace, so a drawn arrow flies flat where a snapped one has begun to fall (his note of 9 Dec; both numbers are
  // first guesses, Session 3174). `pointblank` goes into an opened foe.
  snap: { keys: K.snap, dur: 0.54, loose: 0.24, chain: 0.34, walk: 2.2, stam: 9, dmg: 0.8, post: 0.7, speed: 40, next: 'snap', left: BOW_ARM, noHit: true, shot: true, heavyAt: 0.12 },
  draw: { keys: K.draw, dur: 0.9, hold: 0.42, loose: 0.46, chain: 0.6, breath: 7, walk: 1.9, stam: 8, dmg: 1.0, post: 1.1, speed: 40, full: 85, next: 'snap', left: BOW_ARM, noHit: true, shot: true, drawn: true },
  pointblank: { keys: K.snap, dur: 0.6, loose: 0.24, chain: 0.4, walk: 2.2, stam: 0, dmg: 3.2, post: 0, speed: 40, next: 'snap', left: BOW_ARM, noHit: true, shot: true, crit: true, big: true },

  // foes: wind-ups you can read (0.45 s and more), and a rest after. `heavy` marks the blow a kind keeps for the one
  // in four that is heavy (backlog 1.8; actors/foes.js, `pickMove`); `tell` is its wind-up, by which that one is held.
  // A blow that closes a distance (the lunge, the Warden's charge) is of either weight, as any other is
  f_slash: { keys: slow(K.light1, 0.12, 0.42), dur: 1.25, hit: [0.6, 0.73], dmg: 1.0, post: 1.0, lunge: [0.5, 0.7, 1.3], sfx: 'swing_light', stop: 0.05, tell: 0.54, range: 2.3 },
  f_back: { keys: slow(K.light2, 0.11, 0.38), dur: 1.2, hit: [0.55, 0.68], dmg: 1.0, post: 1.0, lunge: [0.46, 0.64, 1.2], sfx: 'swing_light', stop: 0.05, tell: 0.49, range: 2.3 },
  f_chop: { keys: slow(K.light3, 0.17, 0.5), dur: 1.6, hit: [0.75, 0.87], dmg: 1.5, post: 1.8, lunge: [0.66, 0.84, 1.5], sfx: 'swing_heavy', stop: 0.08, tell: 0.67, range: 2.5, big: true, heavy: true },
  f_lunge: { keys: slow(K.thrust, 0.14, 0.5), dur: 1.5, hit: [0.68, 0.84], dmg: 1.3, post: 1.3, lunge: [0.6, 0.82, 3.6], sfx: 'swing_light', stop: 0.07, tell: 0.64, range: 4.6, minRange: 2.6 },
  // the uncleared: slower still, and they do not stop for a scratch
  d_chop: { keys: slow(K.light3, 0.17, 0.72), dur: 2.0, hit: [0.97, 1.1], dmg: 1.5, post: 2.0, lunge: [0.86, 1.06, 1.3], sfx: 'swing_heavy', stop: 0.08, tell: 0.89, range: 2.4, armor: true, big: true, heavy: true },
  d_sweep: { keys: slow(K.heavy, 0.3, 0.5), dur: 2.0, hit: [0.87, 1.05], dmg: 1.2, post: 1.6, lunge: [0.8, 1.0, 1.4], sfx: 'swing_heavy', stop: 0.07, tell: 0.8, range: 2.6, armor: true },
  /* the Wraith (1.11; the list he passed on 14 Dec 2026: "it keeps its distance and throws the ember"). Its throw is a
     shot made of light that falls a little on its way (`fall`), is aimed part of the way ahead of a mark that is
     moving (`lead`), and bursts `burst` metres about where it lands: so one who stands, or only walks, is caught by it,
     and one who runs, rolls or raises a guard is not. It is not thrown at a mark inside `minRange`. Its claws are for
     one who has closed with it: a rake across and a claw brought down, quicker than the Uncleared's blows and lighter,
     and a blow stops them (no `armor`); the wait after one is `gapK` of the wait after a throw. Every number a first guess */
  wr_ember: { keys: K.hurl, dur: 1.7, loose: 1.0, dmg: 1.0, post: 1.0, speed: 15, fall: 4, lead: 0.5, burst: 0.9, color: [2.8, 0.85, 0.15], ember: true, dart: true, noHit: true, shot: true, wind: 'ember_gather', sfx: 'ember_throw', stop: 0.05, tell: 0.94, range: 14.5, minRange: 4 },
  wr_rake: { keys: slow(K.light1, 0.12, 0.6), dur: 1.4, hit: [0.78, 0.92], dmg: 0.9, post: 1.0, lunge: [0.68, 0.9, 1.2], sfx: 'swing_light', stop: 0.05, tell: 0.72, range: 2.4, reach: 1.9, arc: 1.0, gapK: 0.6 },
  wr_claw: { keys: slow(K.light3, 0.17, 0.62), dur: 1.8, hit: [0.87, 1.0], dmg: 1.2, post: 1.4, lunge: [0.76, 0.96, 1.2], sfx: 'swing_heavy', stop: 0.07, tell: 0.79, range: 2.4, reach: 1.9, arc: 0.9, gapK: 0.6 },
  // the Warden: two hands on a great club
  /* `fell` (Session 3468; his A on DECISION #2903, 23 Dec 2026: "Its big hits knock you down"): a blow of the keeper's
     that lands on the body, neither rolled through nor guarded, puts a player on the ground (FELL, actors/player.js). A number scales the throw: the three swings throw further than
     the charge (his note of 24 Dec, Session 3498) */
  w_sweep: { keys: slow(K.heavy, 0.3, 0.55, 1.1), dur: 2.3, hit: [1.0, 1.24], dmg: 1.0, post: 2.2, lunge: [0.9, 1.2, 2.2], sfx: 'swing_heavy', stop: 0.1, tell: 0.94, range: 5.2, two: true, armor: true, big: true, fell: 1.2 },
  w_back: { keys: slow(stoop(K.light2, 0.17, 0.3, 0.3, 0.1, 0.06), 0.11, 0.5, 1.15), dur: 1.9, hit: [0.76, 0.96], dmg: 0.9, post: 2.0, lunge: [0.66, 0.9, 2.0], sfx: 'swing_heavy', stop: 0.1, tell: 0.7, range: 5.0, two: true, armor: true, big: true, fell: 1.2 },
  w_slam: { keys: slow(K.light3, 0.17, 0.85, 1.1), dur: 2.7, hit: [1.2, 1.36], dmg: 1.5, post: 3.2, lunge: [1.02, 1.3, 2.6], sfx: 'swing_heavy', stop: 0.14, tell: 1.12, range: 5.6, two: true, armor: true, big: true, heavy: true, quake: 5.2, fell: 1.2 },
  w_charge: { keys: slow(stoop(K.thrust, 0.2, 0.32, 0.36, 0.12, 0.08), 0.14, 0.9, 1.1), dur: 2.5, hit: [1.14, 1.5], dmg: 1.2, post: 2.4, lunge: [1.1, 1.5, 11], sfx: 'swing_heavy', stop: 0.12, tell: 1.14, range: 14, minRange: 6.5, two: true, armor: true, big: true, fell: true },
};
/* The blows made in the air (Session 3370; his note of 21 Dec 2026: "We should add jump attacks for melee combat -
   jumping + attack as well as sprint jumping + attack should be separate animations/attacks"). Two a hand, for the
   five hands that strike: a bow, a staff and a wand shoot in the air as they do on the ground.
   `fall`, off a jump: the weapon goes up over the head and is held there (the move's clock stops at its `fall`) until
   the ground is a blade's time away, then comes down as the feet do. It is the hand's own third blow, worth `dmg`
   times as much and `post` times the footing, for `stam` more breath; and `rest` longer before anything follows it.
   `leap`, off a jump taken at more than `off` m/s (a sprint is 7.3, a run 4.9): the hand's held blow, held up through
   the flight as the fall's is and brought down as the feet land, the body carried the way it faces at the pace it left
   the ground with, onto the one it is aimed at (found up to `seek` m ahead) and no nearer than the weapon's own
   distance. Worth `dmg` times the held blow let go at once. (Session 3373, his note of 23 Dec 2026 on the first of
   these: "Needs to work with sprint jumping as well". It was the blow out of a sprint thrown at once in flight: it
   read as the ground's sprint blow, and thrown early it struck nothing.)
   `lead`: how long before the feet touch it begins to come down. A head at the end of a haft starts sooner than a blade, so that it and the feet arrive together (4077).
   One blow a jump, with either button. Nothing is blocked or rolled in the air, so a blow thrown there is answered
   on landing. So the fall's is worth more than the held blow let go at once (steel: 2.47 against 2.0) and less than
   one held to the full (2.94), and it lands 0.6 s after the jump where the held blow lands in 0.37; the leap's sits
   between the held blow and the fall's (2.2), since a run carries it to its mark. Every number is a first guess. The
   sword's and the two-hander's poses are their third blow's, which comes down from over the head; the other three have keys of their own (`topple`, `plunge`; Session 4077) */
export const AIR = { off: 6, after: 0.15, fall: { dmg: 1.7, post: 1.8, stam: 4, rest: 0.14, lead: 0.08 }, leap: { dmg: 1.1, post: 1.1, stam: 3, rest: 0.1, least: 5, seek: 6, more: 1.3 } };
/* a move's keys made larger by `k`: the hand higher where it is over the head, and more lean and crouch. A stand-in until the blow has keys of its own ([bodies], 1.5) */
const more = (keys, k) => keys.map((q) => { const c = q.slice(); if (c.length > 9) { if (c[2] > 1.5) c[2] = 1.5 + (c[2] - 1.5) * k; c[8] *= k; c[9] *= k; } return c; });
function airBlows(third, moving, held, keys, large = AIR.leap.more, lead = AIR.fall.lead) {
  const b = MOVES[third], m = MOVES[moving], h = MOVES[held], F = AIR.fall, L = AIR.leap, r2 = (v) => Math.round(v * 100) / 100;
  const fall = { ...b, keys: keys || b.keys, air: 'fall', lead, fall: r2(b.hit[0] - F.lead), dmg: r2((b.plain || b.dmg) * F.dmg), post: r2(b.post * F.post), stam: b.stam + F.stam, chain: r2(b.chain + F.rest), dur: r2(b.dur + F.rest), big: true, sfx: 'swing_heavy' };
  /* the fall's own blow, overhead, a little larger (`more`), and worth what it was: the held blow's harm and footing by `dmg` and `post`, for the
     sprint blow's breath and `stam` more. (Session 3432; his answer of 23 Dec 2026 on 3373's, which was the held blow's keys, a cut from the side:
     "It should be the same animation as the regular jump attack, maybe slightly more exaggerated - an overhead swing, not a side swipe.") */
  const leap = { ...fall, keys: more(fall.keys, large), air: 'leap', dmg: r2(h.dmg * L.dmg), post: r2(h.post * L.post), stam: m.stam + L.stam, chain: r2(b.chain + L.rest), dur: r2(b.dur + L.rest) };
  for (const d of [fall, leap]) for (const k of ['lunge', 'heavyAt', 'told', 'light', 'third', 'hold', 'plain']) delete d[k];
  MOVES[third + '_fall'] = fall; MOVES[held + '_leap'] = leap;
}
airBlows('light3', 'thrust', 'heavy'); airBlows('fell', 'hew', 'cleave', K.topple, 1.12, 0.14); airBlows('heave', 'batter', 'smash', K.topple, 1.12, 0.14); airBlows('crown', 'drive', 'reap'); airBlows('gut', 'dash', 'pounce', K.plunge, 1.12);
for (const k in MOVES) MOVES[k].name = k;
/* what an enemy with an axe does in place of a blow that is a sword's: the lunge is a chop from over the shoulder, as your axe's running blow is, in the lunge's own time, with its own reach and harm (Session 4034) */
export const AXED = { f_lunge: { ...MOVES.f_lunge, keys: [
  [0.00, 0.34, 1.14, 0.10, 0.10, 0.60, 0.50, -0.30, 0.10, 0.08],
  [0.40, 0.50, 1.56, 0.22, 0.40, 0.60, 0.69, -0.70, 0.00, 0.06],
  [0.66, 0.50, 1.58, 0.20, 0.44, 0.66, 0.60, -0.70, 0.00, 0.08],
  [0.73, 0.42, 1.50, -0.30, 0.30, 0.50, -0.81, -0.20, 0.16, 0.12],
  [0.80, 0.16, 1.24, -0.62, -0.06, 0.10, -0.99, 0.26, 0.28, 0.16],
  [0.86, 0.00, 1.06, -0.60, -0.34, -0.28, -0.90, 0.46, 0.34, 0.18],
  [0.95, -0.20, 0.94, -0.44, -0.72, -0.44, -0.54, 0.60, 0.32, 0.16],
  [1.12, -0.20, 0.94, -0.34, -0.64, -0.40, -0.52, 0.50, 0.24, 0.10], end(1.5)] } };

// What is in the hand decides what the buttons do (docs/design/three-ways-to-fight.md; Michael's A, 8 Dec 2026). A row
// names the move each button begins: `quick` on a tap of attack, `held` on a hold of it or the heavy button, `moving`
// out of a sprint or a roll, `answer` into an opened foe, `fall` and `leap` in the air (AIR, above). `guard` is the share of a blow the thing itself stops when it
// is raised with no shield. Steel's row is the game as built, and an empty hand fights by it too. The bow (1.6), the
// staff and the wand (1.7) and each family of weapon (1.5) are further rows, which an item names in its `hand`. The
// skill a blow raises stays with the weapon (`ITEMS[id].skill`): an axe and a sword share a row and raise different
// skills. What a row's acts are paid in waits for the first row that is not paid in stamina (the staff, 1.7). `two`
// says the thing takes both hands, so a shield worn with it is slung and does nothing.
/* HELD: what a held shot is worth beside a quick one, the bow's full draw and the staff's or the wand's gathered cast
   alike. It was 2.2; his A of 16 Dec 2026 (card `held-shot`) is 1.7 */
export const HELD = 1.7;
/* THE GREAT AXE AND THE MAUL (Session 4078; Michael, 29 Dec 2026: "we should have 2-handed axes and hammers/mauls."). Both take both hands, as the great blade does, and neither is the great
   blade with another head on it.
     the great axe never stops. It is let go round: a cut from the right, then the head carried on behind the back and over the shoulder and round to the same side again, then split straight down;
     held, a whole turn on the heels (`spin`: from when to when the body goes round, once; actors/anim.js), and whoever stands about you is in the way of it. It is shorter than the great
     blade and does its work on more than one (`fat`: how much wider than it is drawn a blow is felt, in metres)
     the maul goes up and comes down. A blow from either shoulder, then one from over the head, and held, the ground is what is struck (`thump`: when the head is down, `r` how far off
     it is felt, and `bowl`, whether it takes them off their feet; game/thump.js). It is the slowest thing there is, and what it lands on stays there
   All of it is a first guess */
Object.assign(K, {
  /* from low behind the right hip, level round at the waist, to well behind the left */
  reave: [
    [0.00, 0.30, 0.98, -0.26, 0.10, 0.72, -0.68, 0.00, 0.00, 0.03],
    [0.24, 0.48, 1.06, 0.30, 0.72, 0.10, 0.68, -1.08, 0.06, 0.14],
    [0.34, 0.54, 1.10, -0.16, 0.93, 0.02, -0.18, -0.62, 0.10, 0.15],
    [0.41, 0.24, 1.12, -0.58, 0.22, 0.00, -0.98, 0.10, 0.16, 0.15],
    [0.48, -0.26, 1.12, -0.46, -0.84, 0.02, -0.54, 0.74, 0.16, 0.14],
    [0.56, -0.44, 1.14, -0.08, -0.90, 0.08, 0.42, 1.12, 0.12, 0.12],
    [0.74, -0.42, 1.20, 0.02, -0.72, 0.24, 0.64, 1.06, 0.06, 0.08], end(1.0)],
  /* and on: over the left shoulder, round behind the head, and in again from the right and down across */
  whirl: [
    [0.00, -0.42, 1.20, 0.02, -0.72, 0.24, 0.64, 1.06, 0.06, 0.08],
    [0.14, -0.20, 1.66, 0.12, -0.52, 0.34, 0.78, 0.60, -0.04, 0.04],
    [0.26, 0.26, 1.74, 0.20, 0.42, 0.32, 0.85, -0.40, -0.08, 0.04],
    [0.36, 0.52, 1.50, -0.06, 0.94, 0.20, 0.22, -0.90, 0.02, 0.08],
    [0.43, 0.40, 1.30, -0.44, 0.58, 0.02, -0.81, -0.30, 0.14, 0.12],
    [0.50, -0.04, 1.10, -0.60, -0.40, -0.18, -0.90, 0.40, 0.22, 0.16],
    [0.58, -0.40, 0.98, -0.28, -0.90, -0.16, -0.10, 0.98, 0.18, 0.15],
    [0.76, -0.38, 0.98, -0.14, -0.84, 0.00, 0.30, 0.88, 0.08, 0.08], end(1.04)],
  /* the third: hands slid together at the foot of the haft, the head at the length of both arms, and down through whatever it is */
  sunder: [
    [0.00, -0.38, 0.98, -0.14, -0.84, 0.00, 0.30, 0.88, 0.08, 0.08],
    [0.18, 0.06, 1.62, 0.16, -0.20, 0.70, 0.68, 0.10, -0.10, 0.02],
    [0.32, 0.14, 1.90, 0.20, 0.02, 0.36, 0.93, -0.12, -0.18, -0.02],
    [0.41, 0.12, 1.88, -0.22, 0.00, 0.94, -0.34, 0.00, 0.04, 0.05],
    [0.48, 0.10, 1.34, -0.66, 0.00, -0.06, -1.00, 0.06, 0.30, 0.17],
    [0.55, 0.08, 0.80, -0.58, 0.00, -0.60, -0.80, 0.08, 0.42, 0.27],
    [0.74, 0.08, 0.82, -0.52, 0.00, -0.56, -0.83, 0.06, 0.28, 0.17], end(1.12)],
  /* held: wound up as far as the back will go, and then the whole of you goes round with it, arms out */
  gyre: [
    [0.00, 0.30, 0.98, -0.26, 0.10, 0.72, -0.68, 0.00, 0.00, 0.03],
    [0.34, 0.46, 1.12, 0.32, 0.70, 0.14, 0.70, -1.16, 0.02, 0.18],
    [0.44, 0.46, 1.12, 0.33, 0.70, 0.14, 0.70, -1.20, 0.02, 0.20],
    [0.54, 0.52, 1.14, -0.30, 0.80, 0.02, -0.60, -0.50, 0.08, 0.14],
    [0.62, 0.40, 1.14, -0.54, 0.46, 0.00, -0.89, -0.12, 0.10, 0.12],
    [0.92, 0.34, 1.12, -0.56, 0.34, 0.00, -0.94, 0.02, 0.10, 0.13],
    [1.04, 0.02, 1.06, -0.58, -0.46, -0.06, -0.88, 0.50, 0.14, 0.15],
    [1.12, -0.34, 1.04, -0.26, -0.90, 0.00, 0.10, 0.96, 0.12, 0.12],
    [1.26, -0.36, 1.04, -0.12, -0.82, 0.06, 0.36, 0.90, 0.06, 0.07], end(1.48)],
  /* running: trailed behind, and hauled up and through on the last stride */
  hale: [
    [0.00, 0.30, 0.98, -0.26, 0.10, 0.72, -0.68, 0.00, 0.10, 0.04],
    [0.18, 0.46, 0.86, 0.30, 0.48, -0.36, 0.80, -0.96, 0.18, 0.12],
    [0.27, 0.54, 0.86, -0.14, 0.88, -0.38, -0.26, -0.56, 0.20, 0.13],
    [0.34, 0.24, 1.06, -0.58, 0.24, -0.10, -0.97, 0.12, 0.16, 0.10],
    [0.41, -0.24, 1.34, -0.44, -0.74, 0.40, -0.54, 0.72, 0.08, 0.06],
    [0.50, -0.38, 1.56, -0.06, -0.60, 0.66, 0.45, 1.00, 0.00, 0.03],
    [0.64, -0.28, 1.42, -0.02, -0.52, 0.62, 0.58, 0.74, 0.00, 0.03], end(0.92)],
  /* into one laid open: the butt drives the head up, the axe goes over in one hand's breadth, and comes down where the neck is */
  lop: [
    [0.00, 0.30, 1.06, -0.24, 0.10, 0.70, -0.70, 0.00, 0.00, 0.04],
    [0.12, 0.22, 1.30, -0.44, 0.10, 0.60, 0.79, 0.30, 0.16, 0.08],
    [0.24, 0.40, 1.74, 0.14, 0.30, 0.46, 0.84, -0.70, -0.10, 0.02],
    [0.36, 0.44, 1.86, 0.02, 0.44, 0.86, 0.26, -0.66, -0.12, 0.00],
    [0.44, 0.26, 1.50, -0.54, 0.26, 0.10, -0.96, 0.02, 0.20, 0.12],
    [0.51, -0.04, 1.00, -0.62, -0.24, -0.46, -0.86, 0.42, 0.42, 0.26],
    [0.64, -0.10, 0.90, -0.54, -0.32, -0.54, -0.78, 0.48, 0.44, 0.28],
    [0.82, -0.04, 0.96, -0.40, -0.20, -0.30, -0.93, 0.30, 0.20, 0.14], end(1.12)],
  // ---- the maul
  /* up beside the right ear, the knees under it, and down */
  drub: [
    [0.00, 0.28, 1.02, -0.26, 0.05, 0.80, -0.60, 0.00, 0.00, 0.03],
    [0.28, 0.40, 1.60, 0.22, 0.30, 0.56, 0.78, -0.62, -0.12, 0.00],
    [0.40, 0.38, 1.70, 0.18, 0.26, 0.62, 0.74, -0.66, -0.15, -0.01],
    [0.49, 0.32, 1.72, -0.22, 0.14, 0.88, -0.46, -0.30, 0.04, 0.05],
    [0.56, 0.20, 1.26, -0.62, 0.02, -0.08, -1.00, 0.10, 0.28, 0.16],
    [0.62, 0.14, 0.80, -0.56, -0.04, -0.62, -0.78, 0.22, 0.42, 0.27],
    [0.80, 0.14, 0.82, -0.52, -0.04, -0.58, -0.81, 0.20, 0.32, 0.20], end(1.16)],
  /* and heaved up by the left, for the other face of it */
  drub2: [
    [0.00, 0.14, 0.82, -0.52, -0.04, -0.58, -0.81, 0.20, 0.32, 0.20],
    [0.20, -0.22, 1.26, -0.24, -0.66, 0.36, -0.10, 0.62, 0.10, 0.10],
    [0.36, -0.22, 1.68, 0.16, -0.34, 0.62, 0.71, 0.60, -0.12, 0.00],
    [0.46, -0.16, 1.74, -0.20, -0.18, 0.88, -0.44, 0.30, 0.04, 0.05],
    [0.53, -0.02, 1.26, -0.62, -0.04, -0.08, -1.00, -0.06, 0.28, 0.16],
    [0.59, 0.04, 0.80, -0.56, 0.04, -0.62, -0.78, -0.16, 0.42, 0.27],
    [0.78, 0.04, 0.82, -0.52, 0.04, -0.58, -0.81, -0.14, 0.32, 0.20], end(1.14)],
  /* the third, straight up and straight down, off the toes */
  stave: [
    [0.00, 0.04, 0.82, -0.52, 0.04, -0.58, -0.81, -0.14, 0.32, 0.20],
    [0.24, 0.10, 1.50, -0.12, 0.02, 0.96, 0.20, -0.04, -0.02, 0.06],
    [0.42, 0.14, 1.92, 0.20, 0.00, 0.40, 0.92, -0.06, -0.20, -0.03],
    [0.51, 0.12, 1.90, -0.24, 0.00, 0.92, -0.40, 0.00, 0.06, 0.05],
    [0.58, 0.10, 1.32, -0.66, 0.00, -0.06, -1.00, 0.04, 0.32, 0.18],
    [0.64, 0.08, 0.74, -0.58, 0.00, -0.62, -0.78, 0.06, 0.46, 0.30],
    [0.86, 0.08, 0.76, -0.54, 0.00, -0.58, -0.81, 0.04, 0.34, 0.22], end(1.26)],
  /* held: as high as it goes, a breath there, and the ground */
  quell: [
    [0.00, 0.28, 1.02, -0.26, 0.05, 0.80, -0.60, 0.00, 0.00, 0.03],
    [0.36, 0.20, 1.92, 0.22, 0.02, 0.20, 0.98, -0.20, -0.24, -0.03],
    [0.48, 0.20, 1.95, 0.24, 0.02, 0.10, 0.99, -0.22, -0.27, -0.04],
    [0.60, 0.16, 1.98, -0.20, 0.00, 0.92, -0.40, -0.04, 0.04, 0.03],
    [0.68, 0.12, 1.34, -0.68, 0.00, -0.04, -1.00, 0.08, 0.36, 0.20],
    [0.74, 0.08, 0.62, -0.58, 0.00, -0.54, -0.84, 0.10, 0.54, 0.38],
    [1.04, 0.08, 0.62, -0.56, 0.00, -0.52, -0.85, 0.10, 0.50, 0.36], end(1.52)],
  /* running: let hang behind, and swung up under them */
  heft: [
    [0.00, 0.28, 0.96, -0.26, 0.05, 0.70, -0.70, 0.00, 0.10, 0.04],
    [0.20, 0.44, 0.92, 0.26, 0.26, -0.42, 0.87, -0.86, 0.22, 0.12],
    [0.30, 0.44, 0.92, 0.06, 0.40, -0.64, 0.60, -0.62, 0.28, 0.14],
    [0.37, 0.32, 0.92, -0.38, 0.16, -0.56, -0.80, -0.12, 0.24, 0.12],
    [0.44, 0.14, 1.30, -0.60, -0.04, 0.26, -0.97, 0.26, 0.06, 0.06],
    [0.52, 0.04, 1.70, -0.30, -0.14, 0.92, -0.36, 0.46, -0.08, 0.00],
    [0.66, 0.06, 1.64, -0.14, -0.12, 0.96, 0.10, 0.40, -0.06, 0.02], end(0.96)],
  /* into one laid open: the head put in the belly end on, and then on the back of the neck */
  fell2: [
    [0.00, 0.30, 1.06, -0.24, 0.05, 0.60, -0.80, 0.00, 0.00, 0.04],
    [0.10, 0.36, 1.10, 0.06, 0.02, 0.06, -1.00, -0.50, 0.06, 0.10],
    [0.18, 0.24, 1.14, -0.46, 0.00, 0.04, -1.00, 0.24, 0.22, 0.12],
    [0.32, 0.26, 1.74, 0.12, 0.10, 0.60, 0.79, -0.30, -0.12, 0.00],
    [0.42, 0.22, 1.92, -0.16, 0.04, 0.95, -0.30, -0.14, 0.02, 0.03],
    [0.49, 0.14, 1.24, -0.66, 0.00, -0.16, -0.99, 0.10, 0.36, 0.20],
    [0.55, 0.10, 0.74, -0.58, 0.00, -0.60, -0.80, 0.14, 0.48, 0.32],
    [0.78, 0.10, 0.76, -0.54, 0.00, -0.56, -0.83, 0.12, 0.40, 0.26], end(1.16)],
});
const TWO = { sfx: 'swing_heavy', two: true, grip: -0.25 };
Object.assign(MOVES, {
  reave: { ...TWO, keys: K.reave, dur: 1.0, hit: [0.35, 0.56], chain: 0.6, stam: 18, dmg: 2.0, post: 1.9, lunge: [0.26, 0.46, 1.0], next: 'whirl', stop: 0.08, heavyAt: 0.2, fat: 0.16 },
  whirl: { ...TWO, keys: K.whirl, dur: 1.04, hit: [0.36, 0.56], chain: 0.62, stam: 18, dmg: 2.0, post: 1.9, lunge: [0.26, 0.46, 1.1], next: 'sunder', stop: 0.08, heavyAt: 0.18, fat: 0.16 },
  sunder: { ...TWO, keys: K.sunder, dur: 1.12, hit: [0.43, 0.58], chain: 0.74, stam: 24, dmg: 3.3, post: 3.2, lunge: [0.32, 0.5, 1.1], next: 'reave', stop: 0.13, heavyAt: 0.24, big: true },
  gyre: { ...TWO, keys: K.gyre, dur: 1.48, hit: [0.5, 1.1], chain: 1.08, stam: 34, dmg: 3.4, post: 4.0, lunge: [0.5, 0.86, 1.3], next: 'reave', stop: 0.07, hold: 0.4, fat: 0.16, spin: [0.5, 1.06], big: true },
  hale: { ...TWO, keys: K.hale, dur: 0.92, hit: [0.27, 0.45], chain: 0.56, stam: 20, dmg: 2.4, post: 2.3, lunge: [0.18, 0.4, 2.6], next: 'whirl', stop: 0.1, fat: 0.16 },
  lop: { ...TWO, keys: K.lop, low: stoop(K.lop, 0.44, 0.3, 0.2, 0.08, 0.05), dur: 1.12, hit: [0.42, 0.56], chain: 0.76, stam: 0, dmg: 3.2, post: 0, lunge: [0.32, 0.5, 1.2], next: 'reave', stop: 0.2, crit: true, big: true },
  drub: { ...TWO, keys: K.drub, dur: 1.16, hit: [0.49, 0.65], chain: 0.72, stam: 21, dmg: 2.45, post: 3.0, lunge: [0.38, 0.56, 1.0], next: 'drub2', stop: 0.13, heavyAt: 0.22, thump: { t: 0.625, r: 0 } },
  drub2: { ...TWO, keys: K.drub2, dur: 1.14, hit: [0.46, 0.62], chain: 0.7, stam: 21, dmg: 2.45, post: 3.0, lunge: [0.35, 0.53, 1.0], next: 'stave', stop: 0.13, heavyAt: 0.2, thump: { t: 0.595, r: 0 } },
  stave: { ...TWO, keys: K.stave, dur: 1.26, hit: [0.52, 0.67], chain: 0.84, stam: 27, dmg: 3.4, post: 4.6, lunge: [0.4, 0.58, 1.1], next: 'drub', stop: 0.17, heavyAt: 0.26, big: true, thump: { t: 0.645, r: 1.5, dmg: 0.5, post: 1.2 } },
  quell: { ...TWO, keys: K.quell, dur: 1.52, hit: [0.6, 0.77], chain: 1.02, stam: 36, dmg: 3.7, post: 5.0, lunge: [0.54, 0.7, 1.3], next: 'drub', stop: 0.18, hold: 0.46, big: true, thump: { t: 0.745, r: 2.4, dmg: 0.9, post: 2.0, bowl: true } },
  heft: { ...TWO, keys: K.heft, dur: 0.96, hit: [0.3, 0.5], chain: 0.6, stam: 22, dmg: 2.6, post: 3.0, lunge: [0.2, 0.43, 2.4], next: 'drub', stop: 0.13 },
  fell2: { ...TWO, keys: K.fell2, dur: 1.16, hit: [0.42, 0.57], chain: 0.8, stam: 0, dmg: 3.2, post: 0, lunge: [0.3, 0.48, 1.1], next: 'drub', stop: 0.22, crit: true, big: true, thump: { t: 0.555, r: 0 } },
});
/* a great axe in an enemy's hands: your own round blow, its fellow and the split, each held back long enough to be read (Session 4078) */
Object.assign(MOVES, {
  f_reave: { ...TWO, keys: slow(K.reave, 0.24, 0.36), dur: 1.6, hit: [0.71, 0.92], dmg: 1.2, post: 1.6, lunge: [0.6, 0.84, 1.6], stop: 0.08, tell: 0.68, range: 3.0, fat: 0.1, name: 'f_reave' },
  f_sunder: { ...TWO, keys: slow(K.sunder, 0.32, 0.6), dur: 2.3, hit: [1.03, 1.18], dmg: 1.8, post: 2.6, lunge: [0.92, 1.1, 1.4], stop: 0.13, tell: 0.98, range: 3.0, big: true, heavy: true, name: 'f_sunder' },
});
/* and what such a one does in place of a sword's blows (`moves`, actors/foes.js) */
export const GREATED = { f_slash: MOVES.f_reave, f_back: MOVES.f_reave, f_chop: MOVES.f_sunder, f_lunge: MOVES.f_sunder };
airBlows('sunder', 'hale', 'gyre'); airBlows('stave', 'heft', 'quell');
/* off a jump at a run the maul's is its held blow come down from higher: the same ring in the ground, and the same nobody left standing in it */
MOVES.quell_leap.thump = { ...MOVES.quell.thump, t: MOVES.stave.thump.t };
for (const k in MOVES) MOVES[k].name = k;

export const HANDS = {
  /* `near`: how close to a foe's edge a blow's step stops, which is the weapon's length in the hand. A sword's is 1.05.
     `harm`: the kind of harm the weapon does, which some foes care about (game/weakness.js) */
  steel: { quick: 'light1', held: 'heavy', moving: 'thrust', fall: 'light3_fall', leap: 'heavy_leap', answer: 'riposte', guard: 0.8, harm: 'edge' },
  /* the shortest blade asks you in: its step stops closer, its guard turns half a blow, and it is back in hand first */
  /* the weight at the far end: slower to come and worse to meet. A haft turns less of a blow than a blade's flat */
  axe: { quick: 'chop', held: 'cleave', moving: 'hew', fall: 'fell_fall', leap: 'cleave_leap', answer: 'brain', guard: 0.7, near: 1.0, harm: 'hew' },
  /* the axe's weight, pace, guard and reach, swung its own way: round where the axe comes down, and down where the axe goes round */
  mace: { quick: 'clout', held: 'smash', moving: 'batter', fall: 'heave_fall', leap: 'smash_leap', answer: 'upend', guard: 0.7, near: 1.0, harm: 'weight' },
  /* both hands, so nothing is held beside it: the shield is slung and the torch put away */
  great: { quick: 'mow', held: 'reap', moving: 'drive', fall: 'crown_fall', leap: 'reap_leap', answer: 'behead', guard: 0.6, two: true, near: 1.45, harm: 'edge' },
  /* the great axe and the maul (Session 4078). `through`: how much of what armour turns aside it is still turned by. Steel does not stop a maul as it stops an edge; what is all but proof
     against any blow (the giant's dark stone) is so against this one too */
  greataxe: { quick: 'reave', held: 'gyre', moving: 'hale', fall: 'sunder_fall', leap: 'gyre_leap', answer: 'lop', guard: 0.6, two: true, near: 1.3, harm: 'hew' },
  maul: { quick: 'drub', held: 'quell', moving: 'heft', fall: 'stave_fall', leap: 'quell_leap', answer: 'fell2', guard: 0.6, two: true, near: 1.2, harm: 'weight', through: 0.2 },
  dagger: { quick: 'stab', held: 'pounce', moving: 'dash', fall: 'gut_fall', leap: 'pounce_leap', answer: 'shiv', guard: 0.5, near: 0.62, harm: 'point' },
  bow: { quick: 'snap', held: 'draw', moving: 'snap', answer: 'pointblank', guard: 0.4, two: true, harm: 'point' },
  /* `mage`: a hand that casts (MAGE, above). Its guard is a ward, which stops the whole of a blow for stamina */
  staff: { quick: 'dart', held: 'gather', moving: 'dart', answer: 'unbound', guard: 1, two: true, mage: true, harm: 'word' },
  /* one hand, so the other may hold a shield: the shield is then the guard, paid in breath like all guards. With no shield its guard is the ward, as the staff's is (state.js, `ward`) */
  wand: { quick: 'flick', held: 'bolt', moving: 'flick', answer: 'loosed', guard: 1, mage: true, harm: 'word' },
};
for (const k in HANDS) HANDS[k].name = k;
/* LONGER: a chain with one blow more in it for a hand that knows its weapon (his idea, 29 Dec 2026: "sword 50 unlocks step 4 in the combo chain, a slightly more
   powerful attack"; Session 4077; the plan for the other weapons is docs/design/longer-chains.md). `after` is the blow it follows, `at` the skill it wants. It is on
   its link only (the world's flag `longer`) until he passes it. The breath (END) comes after the last blow of the chain as it then is */
export const LONGER = { steel: { after: 'light3', blow: 'light4', skill: 'blade', at: 50 } };
/* END: the breath after a chain of quick blows (his note, 29 Dec 2026: "we probably need to add a slight cooldown/buffer at the end of a combo chain, maybe
   like a 1 second pause. It's pretty easy to spam attacks right now"; Session 4077). `secs` a hand: from the moment its last blow is past landing, how long before
   another blow can begin. Everything but a blow is free in it: you walk, guard, roll, jump and drink, and none of those shortens it.
     - A press in it is kept if it comes in its last `keep` seconds, and a button still down as it ends begins the held blow.
     - The last blow of a chain is the one whose `next` is a chain's first (`ends`). One put down after one or two blows owes `cut` of the whole, one and two. While
       that runs a press takes the chain up again where it was, so to tap slowly is never refused; a roll, a guard or a jump breaks it off. A blow taken
       breaks it off too, and wipes out what it owed: that was price enough.
     - A held blow, an answer and a blow off a jump are no chain's end and owe nothing: they put off what is owed from a chain they were thrown out of, and no
       more. But a second held blow on the heels of the first (`heavy` seconds) is a chain of two, and owes the whole. A cast that is held is paid for in magicka, and is not counted so.
     - A blow turned with a parry, and an answer, wipe out what is owed. The bow has none of this: its string is its own pause.
   It is seen: the last stroke is held, low and spent, for as long as the breath runs, and the weapon comes up as the next blow may begin (`stay`, actors/player.js and anim.js). Its length is as it was.
   (His note, 29 Dec 2026: "it just looks like the player is just standing still ready to swing, but they are unable"; Session 4120)
   What the breath takes from one who fights well the last blow gives back, and no other: 2.0 for a sword's where it was 1.45, 1.35 for a dagger's (0.94), 2.6 for an
   axe's and a mace's (2.05), 0.85 for a dart (0.6); a two-hander's lost nothing. `plain` on it is what it was, and is all it does to an
   enemy who has not been made to miss, turned or staggered (`earned`, actors/clearing.js; one too plain to count your blows pays any chain begun `look` seconds after the last breath): given to everybody it paid one who only clicks, who won the bouts at the tiltyard by it.
   A blow off a jump is reckoned from `plain` too.
   A hand with no row here has `other`. All of it is in actors/player.js (`owes`, `mayStrike`) */
export const END = { other: 1, steel: 1, axe: 1, mace: 1, great: 1.1, greataxe: 1.1, maul: 1.2 /* (Session 4078) */, dagger: 0.6 /* its three are over in half a sword's time, and it lives by short openings */, staff: 1, wand: 0.9, bow: 0, cut: [0, 0.6, 0.8], keep: 0.35, heavy: 0.5, look: 0.35 };
const FIRST = new Set(Object.values(HANDS).map((h) => h.quick));
/* whether a quick blow is the last of its chain */
export const ends = (def) => !!def.next && FIRST.has(def.next) && !FIRST.has(def.name) && !def.hold && !def.crit && !def.air;
export const handOf = (item) => HANDS[item && item.hand] || HANDS.steel;
