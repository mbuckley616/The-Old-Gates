/* The nineteen bones every person moves by: name, the bone it hangs from, and where it rests. (A file of its own since
   Session 3778, so that a thread that makes a body's shape reads this and not the whole of rig.js, which hands it on) */
export const HUMAN_BONES = [
  ['hips', null, 0, 0.98, 0], ['spine', 'hips', 0, 1.1, 0], ['chest', 'spine', 0, 1.27, 0], ['neck', 'chest', 0, 1.5, 0], ['head', 'neck', 0, 1.58, 0],
  ['armR', 'chest', 0.2, 1.435, 0], ['foreR', 'armR', 0.2, 1.155, 0], ['handR', 'foreR', 0.2, 0.895, 0],
  ['armL', 'chest', -0.2, 1.435, 0], ['foreL', 'armL', -0.2, 1.155, 0], ['handL', 'foreL', -0.2, 0.895, 0],
  ['thighR', 'hips', 0.095, 0.94, 0], ['shinR', 'thighR', 0.095, 0.51, 0], ['footR', 'shinR', 0.095, 0.085, 0], ['toeR', 'footR', 0.095, 0.03, -0.12],
  ['thighL', 'hips', -0.095, 0.94, 0], ['shinL', 'thighL', -0.095, 0.51, 0], ['footL', 'shinL', -0.095, 0.085, 0], ['toeL', 'footL', -0.095, 0.03, -0.12],
];
