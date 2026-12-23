/* global THREE */
// The first time Varek speaks with you, as two links (Session 3431; docs/story/varek-first-meeting.md).
// Michael, 23 Dec 2026, on the writers' card that asked which version he wants: "Honestly I need these to be made into
// jump ins. I am between A and B. I also really want to see Varek in the flesh." So this is a stage for two drafts, and
// nothing of it is in the game: it is built when one of its jump-ins is opened (`varek-a`, `varek-b` and their second
// answers, game/jumps.js) and taken down when anything else begins.
//
// What is here. A stand-in for the wedding feast: a flagged terrace over the vale's bay at night, a long table under
// lamps, eight of the vale's own people seated and eating. You sit at it. He walks down the air, sits opposite, and the
// conversation plays exactly as its draft has it (story/draft.js reads the draft's own file: no line is written here).
// When it ends the jump-in offers, in a panel of its own that is not talk, the next time you wake after dying, as
// often as you like: for A the page he leaves where you wake, to read; for B, him standing a little way off, or
// nobody if you told him to stay away. The same panel plays the meeting again as somebody else (what you told the
// voice, how often you have died, whether you broke a gate), so that every line of both drafts can be reached.
//
// What is a stand-in: the place (the Mark's garrison town is not built), the guests (the vale's people, seated), the
// page (a pale sheet and a card to read it on), where you wake (the vale's first resting place, as a death there
// does) and, until Session 3430's body is in, Varek himself (`varekBody`, one function). Nothing here is saved, and
// nothing touches S: what the meeting remembers lives in this module for as long as the link is open.
import { G } from './ctx.js';
import { S } from './state.js';
import { Talk } from './quests.js';
import { fadeTo, place, REST } from './play.js';
import { Zones } from '../world/collide.js';
import { heightAt } from '../world/land.js';
import { Mesher, SURF } from '../world/kit.js';
import { buildHuman } from '../actors/rig.js';
import { HumanAnim } from '../actors/anim.js';
import { LOOKS } from '../actors/folk.js';
import { Input } from '../core/input.js';
import { rng, lerp, clamp, smooth, dampAngle } from '../core/util.js';
import { loadDraft, treeOf, meeting, pageOf, unknown } from '../story/draft.js';

/* where the terrace stands (open grass above the bay's south-west shore, off every road and round), its half-sizes,
   and the hour. You sit on the north bench and face south, where he comes down. All first guesses */
export const FEAST = { x: 220, z: 360, hx: 9.5, hz: 7, hour: 21.6, seat: 0.8 };
export const FEAST_AT = [FEAST.x, FEAST.z - FEAST.seat, Math.PI];
/* a seated body: how high its hips are held over the floor, and how far the thigh and the shin are turned */
const SEAT = { hip: 0.56, thigh: 1.44, shin: -1.4, top: 0.46 };
/* his way down the air, from the terrace's middle: where he is first seen, where his feet meet the flags, and where he
   stands before he sits; metres a second on it. And where he stands when you wake, from where you wake: metres, and
   radians off the way you face */
const AIR = { from: [-3.2, 11.5, 23], to: [0.3, 0, 3.4], bench: [0, 0, 1.3], pace: 2.3, sit: 0.9 };
const NEAR = { d: 9, off: [-0.5, 0.5, -0.95, 0.95] };
/* the setups the panel offers, beside what the opening's four answers are called there */
const WANTS = [['breakfast', 'Breakfast'], ['home', 'To go home'], ['debt', 'To pay a debt'], ['who', 'To know who put you here'], ['', 'You were never asked']];
const DEATHS = [[0, 'never'], [1, 'once'], [7, '7 times']];
const GATES = [[true, 'you broke one'], [false, 'you broke neither']];

/* His body. Session 3430 is drawing him (actors/varek.js, `buildVarek`). That module is asked for when a link is
   opened: if it is there, he is his own body, which sits, walks and handles his list by itself; if it is not on
   this build yet, he is a stand-in from the people the game has (a slight man in plain dark clothes, as both drafts
   have him), sat down as the guests are. Nothing here need change when his body lands */
let his = null;   /* actors/varek.js once asked for: the module, or false where there is none */
const hisBody = () => (his !== null ? Promise.resolve(his) : import('../actors/varek.js').then((m) => (his = m && m.buildVarek ? m : false), () => (his = false)));
const STANDIN = { skin: 0xb9a48e, hair: 0x1a1816, hairStyle: 'short', tunic: 0x1c1c22, dress: 0x1c1c22, sleeve: 0x1c1c22, trousers: 0x141416, boots: 0x08080a, leather: 0x101012, trim: 0x2c2c34, skirt: 'long', bulk: 0.84, shoulders: 0.88 };
/* Which Varek comes to the table: the one drawn from the concept art (tall, bald, gaunt, a torn black robe, hanging a
   hand over the ground; actors/varek-art.js), which Michael asked to see on 23 Dec 2026 ("Having him appear to be just
   a 'guy' feels kind of lame"), or the canon's plain man. This is the one switch: false is the plain man again */
export const VAREK_ART = true;
const VAREK_SCALE = 0.94, TABLE = 0.775;
function varekBody() {
  if (!his) return person(buildHuman(STANDIN), VAREK_SCALE, 'feast:varek');
  const rig = his.buildVarek({ art: VAREK_ART, pose: 'stand', seat: SEAT.top, table: TABLE }), o = person(rig, rig.anim.scale, 'feast:varek', rig.anim); o.own = true; return o;
}

/* who is at the table: a look of the vale's, where along the bench (m), which bench (-1 the north, yours), its size */
const GUESTS = [['nessa', -2.55, -1, 0.96], ['tom', -1.4, -1, 1], ['sera', 1.3, -1, 1], ['finn', 2.45, -1, 0.66], ['barnaby', -2.5, 1, 1], ['mira', -1.35, 1, 0.95], ['edna', 1.5, 1, 0.93], ['captain', 2.65, 1, 1.02]];

const V3 = THREE.Vector3, _q = new THREE.Quaternion(), _e = new THREE.Euler(), _a = new V3(), _b = new V3();
let stage = null, ui = null;
const YOURS = (P) => rests(0.98 - SEAT.hip, 1)(P);   /* your own hands, on the table by your bowl (actors/player.js, `pose`) */
const F = { on: false, id: '', draft: null, M: null, setup: null, at: '', t: 0, closed: false, wakes: 0, page: null, reading: false, ready: null, lastTo: undefined };

// ---- the bodies
/* a body sat down: the hips lowered to the bench and the legs folded, laid over whatever the animator made of them
   (k: how far, 0 standing to 1 seated). The arms and the head are the animator's, carried down with the hips */
function seat(rig, scale, k) {
  if (k <= 0) return; const b = rig.bones;
  b.hips.position.y = lerp(b.hips.position.y, SEAT.hip / scale, k); b.hips.position.z = lerp(b.hips.position.z, 0.06, k);
  for (const [th, sh, ft, side] of [[b.thighR, b.shinR, b.footR, 1], [b.thighL, b.shinL, b.footL, -1]]) {
    th.quaternion.slerp(_q.setFromEuler(_e.set(SEAT.thigh, 0, side * 0.05)), k); sh.quaternion.slerp(_q.setFromEuler(_e.set(SEAT.shin, 0, 0)), k); ft.quaternion.slerp(_q.setFromEuler(_e.set(-0.04, 0, 0)), k);
  }
}
/* eating: one hand rests by the bowl and the other goes from it to the mouth and back, each at their own pace. The
   places are a standing body's (the animator's), so each is asked for as much higher as the hips are let down */
const HAND = 0.87;   /* how high over the floor a hand lies on the table, m */
const eats = (ph, pace, drop, sc) => (P, t) => {
  const k = (t * pace + ph) % 1, up = k < 0.55 ? 0 : smooth(0.55, 0.72, k) * (1 - smooth(0.86, 1, k)), y = HAND / sc + drop;
  P.rw = 1; P.lw = 0.9; P.rh.set(0.15 - up * 0.11, y + up * 0.27, -0.4 + up * 0.2); P.lh.set(-0.17, y, -0.36); P.rd.set(0, 0.5, -0.86); P.lean = 0.07 + up * 0.06; P.head = -0.1 - up * 0.18;
};
const rests = (drop, sc) => (P) => { const y = HAND / sc + drop; P.rw = 0.9; P.lw = 0.9; P.rh.set(0.15, y, -0.36); P.lh.set(-0.15, y, -0.38); P.rd.set(0, 0.5, -0.86); P.lean = 0.04; };
/* his hands while he sits: the notebook open before him in the left, the right by it */
const writes = (drop, sc) => (P, t) => { const k = Math.sin(t * 1.1) * 0.5 + 0.5, y = HAND / sc + drop; P.rw = 0.9; P.lw = 0.95; P.rh.set(0.1, y + k * 0.015, -0.37); P.lh.set(-0.11, y + 0.01, -0.4); P.rd.set(0, 0.5, -0.86); P.lean = 0.05; };
function person(rig, scale, seed, has) {
  const anim = has || new HumanAnim(rig, { scale, r: rng(seed) }); rig.root.visible = false; G.scene.add(rig.root);
  return { rig, anim, scale, st: { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, vy: 0, mode: 'move', u: 0, armed: false, block: false, action: null, gesture: null, look: null }, sat: 0 };
}

// ---- the stage: built once, the first time one of the links is opened, and only shown while one is open
function build() {
  if (stage) return stage;
  const A = FEAST, M = new Mesher(3431), g = new THREE.Group(); let hi = -1e9;
  for (let x = -A.hx; x <= A.hx; x += 1.5) for (let z = -A.hz; z <= A.hz; z += 1.5) hi = Math.max(hi, heightAt(A.x + x, A.z + z));
  const top = +(hi + 0.4).toFixed(2), R = rng('feast:stage'), W = (x, z) => [A.x + x, A.z + z];
  M.at(A.x, top, A.z);
  /* the terrace: a block of old stone standing out of the slope, flagged, with a low wall on three sides and the
     south open to the hill */
  M.ink(0x4d4a46, SURF.stone, 0.06).box(0, -2.5, 0, A.hx, 2.5, A.hz, 0, 1);
  for (let j = 0, z = -A.hz; z < A.hz - 0.01; j++, z += 1.4) for (let x = -A.hx - (j & 1 ? 0.9 : 0); x < A.hx - 0.01; x += 1.8) {
    const xa = Math.max(-A.hx, x) + 0.02, xb = Math.min(A.hx, x + 1.8) - 0.02, k = 0.82 + R() * 0.3, c = new THREE.Color(0x6a655d).multiplyScalar(k);
    M.ink(c.getHex(), SURF.slab, 0.05).box((xa + xb) / 2, 0.012, z + 0.7, (xb - xa) / 2, 0.012, 0.68, 0, 1);
  }
  M.ink(0x57534d, SURF.stone, 0.08);
  M.box(0, 0.45, -A.hz + 0.22, A.hx, 0.45, 0.22).box(-A.hx + 0.22, 0.45, 0, 0.22, 0.45, A.hz).box(A.hx - 0.22, 0.45, 0, 0.22, 0.45, A.hz);
  M.ink(0x63605a, SURF.stone, 0.05).box(0, 0.93, -A.hz + 0.22, A.hx, 0.03, 0.27).box(-A.hx + 0.22, 0.93, 0, 0.27, 0.03, A.hz).box(A.hx - 0.22, 0.93, 0, 0.27, 0.03, A.hz);
  /* the long table on trestles and its two benches */
  M.ink(0x5a4630, SURF.wood, 0.08).box(0, 0.74, 0, 3.4, 0.035, 0.47, 0, 1);
  for (const x of [-2.7, 0, 2.7]) M.box(x, 0.36, 0, 0.05, 0.36, 0.36).box(x, 0.2, 0, 0.03, 0.03, 0.4);
  for (const s of [-1, 1]) { M.ink(0x4e3c28, SURF.wood, 0.08).box(0, SEAT.top - 0.025, s * A.seat, 3.4, 0.025, 0.17, 0, 1); for (const x of [-3, -1, 1, 3]) M.box(x, 0.21, s * A.seat, 0.04, 0.21, 0.15); }
  /* what is on it: a bowl and a cup at every place, loaves, jugs, a dish of something, two candles */
  const places = [...GUESTS.map((q) => [q[1], q[2]]), [0, -1], [0, 1]];
  for (const [x, s] of places) {
    if (s > 0 && x === 0) continue;   /* nobody laid a place for him */
    M.ink(0x7a6a52, SURF.plain, 0.06).drum(x, 0.775, s * 0.27, 0.075, 0.115, 0.055, 9, false); M.ink(0xb89a5a, SURF.plain, 0.1).drum(x, 0.81, s * 0.27, 0.095, 0.095, 0.004, 9, true);
    M.ink(0x6e6a64, SURF.plain, 0.05).drum(x + 0.24, 0.775, s * 0.2, 0.035, 0.042, 0.1, 7, true);
  }
  for (const [x, z] of [[-1.9, 0.02], [0.75, -0.04], [2.0, 0.05]]) M.ink(0xa87840, SURF.plain, 0.12).drum(x, 0.775, z, 0.17, 0.12, 0.09, 8, true);
  for (const [x, z] of [[-0.8, 0.03], [1.4, 0.0]]) { M.ink(0x6a5038, SURF.plain, 0.06).drum(x, 0.775, z, 0.09, 0.1, 0.2, 8, false).drum(x, 0.975, z, 0.1, 0.055, 0.07, 8, true); }
  M.ink(0x565048, SURF.plain, 0.05).drum(-0.05, 0.775, 0.0, 0.2, 0.24, 0.035, 10, true); M.ink(0x8a4a30, SURF.plain, 0.12).drum(-0.05, 0.81, 0.0, 0.17, 0.1, 0.07, 8, true);
  const lamps = [], fires = [];
  for (const x of [-2.9, 2.95]) { M.ink(0xd8ceb0, SURF.plain, 0.03).drum(x, 0.775, 0, 0.022, 0.022, 0.16, 6, true); M.ink(0xffb060, SURF.ember, 0).box(x, 0.965, 0, 0.012, 0.03, 0.012, 0, 1); lamps.push({ x: A.x + x, y: top + 0.97, z: A.z, zone: 'vale' }); }
  /* the lamps: four posts at the corners, lines strung between them and across over the table, a lantern every pace
     or two. Two of them give the light the table is seen by (the game lights three fires at once: play.js) */
  const posts = [[-8.4, -5.8], [8.4, -5.8], [-8.4, 5.8], [8.4, 5.8]], PH = 3.7;
  for (const [x, z] of posts) M.ink(0x3a2c1e, SURF.wood, 0.06).box(x, PH / 2, z, 0.06, PH / 2, 0.06);
  const string = (a, b, n, sag) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    M.ink(0x2a2018, SURF.plain, 0).box((a[0] + b[0]) / 2, PH - 0.05, (a[1] + b[1]) / 2, Math.hypot(dx, dz) / 2, 0.01, 0.01, Math.atan2(-dz, dx));
    /* each lantern on a thread of its own, the longest in the middle, so that the row hangs in a curve */
    for (let i = 1; i <= n; i++) { const u = i / (n + 1), x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), hang = 0.12 + Math.sin(u * Math.PI) * sag, y = PH - 0.05 - hang - 0.07;
      M.ink(0x2a2018, SURF.plain, 0).box(x, PH - 0.05 - hang / 2, z, 0.006, hang / 2, 0.006); M.ink([0xffb060, 0xffa048, 0xffc070][i % 3], SURF.ember, 0).box(x, y, z, 0.055, 0.07, 0.055, 0, 1); lamps.push({ x: A.x + x, y: top + y, z: A.z + z, zone: 'vale' }); }
  };
  string(posts[0], posts[3], 7, 0.8); string(posts[1], posts[2], 7, 0.8); string(posts[0], posts[1], 6, 0.4); string(posts[2], posts[3], 6, 0.4);
  for (const x of [-2.6, 2.6]) fires.push({ x: A.x + x, y: top + 2.55, z: A.z, r: 0.85, amber: true, ring: true, zone: 'vale', color: [1.0, 0.62, 0.3] });
  /* a brazier in the corner, a cask on its stand and two crates by the wall */
  M.ink(0x2c2a28, SURF.plain, 0.04).drum(-7.2, 0, 4.6, 0.09, 0.07, 0.7, 6, false).drum(-7.2, 0.7, 4.6, 0.2, 0.36, 0.2, 9, false); M.ink(0xff8a30, SURF.ember, 0).drum(-7.2, 0.88, 4.6, 0.3, 0.3, 0.02, 9, true);
  fires.push({ x: A.x - 7.2, y: top + 1.0, z: A.z + 4.6, r: 0.55, amber: true, zone: 'vale' });
  M.ink(0x5a4630, SURF.wood, 0.08).box(6.9, 0.3, -5.0, 0.5, 0.3, 0.3); M.ink(0x6a4e30, SURF.wood, 0.08).log(6.9, 0.98, -5.0, 0.4, 0.55, 10, 0);
  M.ink(0x57452f, SURF.wood, 0.1).box(-7.6, 0.32, -5.3, 0.36, 0.32, 0.36, 0.2).box(-6.7, 0.26, -5.5, 0.3, 0.26, 0.3, -0.15);
  const mesh = M.mesh('feast'); g.add(mesh); g.visible = false; G.scene.add(g);
  /* the page: a pale sheet, lying by your bowl or on the ground where you wake */
  /* (where you wake it is held up out of the grass in a split stick, so that it is seen: the stick is this jump-in's) */
  const sheet = new THREE.Group(), leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.27), new THREE.MeshBasicMaterial({ color: 0x8a8068, side: THREE.DoubleSide })), stick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.62, 0.03), new THREE.MeshBasicMaterial({ color: 0x3a2a1a }));
  sheet.add(leaf, stick); sheet.visible = false; G.scene.add(sheet); sheet.leaf = leaf; sheet.stick = stick;
  /* lying flat (the table), or held up in the stick and turned to `yaw` (where you wake) */
  sheet.lay = (x, y, z, yaw, up) => { sheet.position.set(x, y, z); sheet.rotation.set(0, yaw, 0); stick.visible = up; stick.position.set(0, 0.31, 0); leaf.material.color.setHex(up ? 0xe4dab8 : 0x8a8068); if (up) { leaf.position.set(0, 0.7, 0.02); leaf.rotation.set(-0.25, 0, 0.06); leaf.scale.setScalar(1.25); } else { leaf.position.set(0, 0, 0); leaf.rotation.set(-Math.PI / 2, 0, 0.3); leaf.scale.setScalar(1); } sheet.visible = true; };
  /* the people */
  const guests = GUESTS.map(([k, x, s, sc], i) => { const o = person(buildHuman(LOOKS[k] || LOOKS.tom), sc, 'feast:' + k); const [wx, wz] = W(x, s * A.seat); Object.assign(o.st, { x: wx, y: top, z: wz, yaw: s < 0 ? Math.PI : 0 }); o.sat = 1; o.eat = eats(R(), 0.11 + R() * 0.07, 0.98 - SEAT.hip / sc, sc); o.glance = 3 + i * 2.3; o.side = s; return o; });
  /* (he is made when his body has been asked for: `Feast.start`) */
  return (stage = { g, mesh, top, lamps, fires, sheet, guests, varek: null, W, floor: null, air: null });
}
const local = (v) => [FEAST.x + v[0], stage.top + v[1], FEAST.z + v[2]];
/* the air he walks on: a floor laid along his way down, which holds only one who stands on it. His feet find it as a
   body's find any floor, so he treads it */
function layAir() {
  liftAir();
  const a = local(AIR.from), b = local(AIR.to), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
  stage.air = Zones.vale.floor((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, 0.9, L / 2 + 0.6, yaw, (lx, lz) => lerp(a[1], b[1], clamp((lz + L / 2) / L, 0, 1)), true);
}
function liftAir() { if (!stage || !stage.air) return; const Fl = Zones.vale.floors, i = Fl.indexOf(stage.air); if (i >= 0) Fl.splice(i, 1); stage.air = null; }

// ---- the jump-in's own panel, and the page to read: plain, and not talk
const CSS = `
.feast{position:absolute;inset:0;pointer-events:none;font-family:var(--body);color:#eadfc6;z-index:6}
.feast .fp{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(640px,92vw);max-height:92vh;overflow:auto;padding:18px 24px 16px;background:rgba(12,9,6,.9);border:1px solid rgba(160,122,56,.8);border-radius:4px;display:none;pointer-events:auto}
.feast.panel .fp{display:block}
.feast h3{margin:0 0 2px;font:400 24px var(--display);letter-spacing:.06em;color:#f0d890}
.feast .fp p{margin:0 0 10px;font:15px/1.4 var(--body);color:#cfc3a6}
.feast .fp button{display:block;width:100%;margin:6px 0;padding:7px 12px;text-align:left;font:18px var(--fell);color:#f4ead0;background:rgba(40,30,18,.85);border:1px solid rgba(160,122,56,.7);border-radius:3px;cursor:pointer}
.feast .fp button:hover{background:rgba(70,52,28,.95)}
.feast .fp button i{display:inline-block;min-width:20px;margin-right:9px;padding:0 5px;font:600 12px/17px var(--body);font-style:normal;color:#e8c880;border:1px solid rgba(160,122,56,.7);border-radius:3px;text-align:center}
.feast .fp button small{display:block;margin:1px 0 0 39px;font:14px var(--body);color:#b9ad90}
.feast .rows{margin:12px 0 2px;padding-top:10px;border-top:1px solid rgba(160,122,56,.4)}
.feast .row{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:5px 0}.feast .row span{flex:0 0 100%;font:14px var(--body);color:#b9ad90}
.feast .row button{display:inline-block;width:auto;margin:0;padding:3px 10px;font:15px var(--body)}
.feast .row button.is{background:#7a5a24;border-color:#e8c880;color:#fff6dc}
.feast .fbar{position:absolute;left:50%;bottom:5%;transform:translateX(-50%);padding:5px 14px 6px;font:17px var(--fell);background:rgba(12,9,6,.75);border:1px solid rgba(160,122,56,.7);border-radius:3px;white-space:nowrap;display:none}
.feast.wake .fbar,.feast.wait .fbar{display:block}
.feast .fbar b{display:inline-block;min-width:20px;margin:0 6px 0 2px;padding:0 5px;border:1px solid rgba(160,122,56,.8);border-radius:3px;background:rgba(20,15,10,.75);color:#e8c880;font:600 12px/17px var(--body);text-align:center}
.feast .pg{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%) rotate(-1.4deg);width:min(430px,84vw);display:none;pointer-events:auto}
.feast.read .pg{display:block}
.feast .pg .sheet{padding:40px 38px 46px;background:linear-gradient(#e4d6b0,#d3c296);color:#2a2118;box-shadow:0 10px 40px rgba(0,0,0,.7);font:italic 30px/1.35 var(--fell);text-shadow:none;min-height:120px}
.feast .pg .why{margin-top:14px;transform:rotate(1.4deg);text-align:center;font:15px/1.4 var(--body);color:#eadfc6;text-shadow:0 1px 3px #000}
`;
function el(tag, cls, into, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; if (into) into.appendChild(e); return e; }
function page() {
  if (ui) return ui;
  const st = el('style', '', document.head); st.textContent = CSS;
  const root = el('div', 'feast', document.getElementById('ui') || document.body), fp = el('div', 'fp', root), bar = el('div', 'fbar', root), pg = el('div', 'pg', root), sheet = el('div', 'sheet', pg), why = el('div', 'why', pg);
  window.addEventListener('keydown', (e) => {
    if (!F.on || G.paused || e.repeat) return;
    if (F.reading) { if (['Escape', 'Enter', 'Space'].includes(e.code) || (e.code === 'KeyE' && F.at !== 'wake')) shut(); return; }
    if (F.at === 'after') { const n = e.code.startsWith('Digit') ? +e.code.slice(5) : 0, b = n && ui.acts[n - 1]; if (b) b(); }
    else if (F.at === 'wake') { if (e.code === 'KeyN') wake(); else if (e.code === 'KeyB') back(); }
  });
  return (ui = { root, fp, bar, pg, sheet, why, acts: [] });
}
const mode = (m) => { const u = page(); u.root.className = 'feast' + (m ? ' ' + m : ''); };
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const isA = () => F.id === 'varek-a';
/* what he took away from the table, in the jump-in's own plain words (not his, and not the draft's) */
function remembers() {
  const M = F.M, w = (k) => (WANTS.find((q) => q[0] === k) || [0, { answer: 'him to answer for Ashenmoor', book: 'to know what is in his book', alone: 'him to leave you alone' }[k] || '?'])[1].replace(/^To /, 'to ').replace(/^Breakfast/, 'breakfast');
  const got = M.got === 'yes' ? 'you got what you wanted (' + w(M.want) + ')' : M.got === 'no' ? 'you still want it (' + w(M.want) + ')' : M.got === 'else' ? 'you want something else now: ' + w(M.now) : M.got === 'late' ? 'he asked you tonight, and you want ' + w(M.want) : 'you never answered his question';
  return 'What he wrote down: ' + got + (isA() ? '.' : M.watch === false ? '; and he is to stay away.' : M.watch ? '; and he may watch.' : '.');
}
function panel() {
  const u = page(), M = F.M; u.fp.innerHTML = ''; u.acts = [];
  el('h3', '', u.fp, 'The meeting is over'); el('p', '', u.fp, remembers());
  const act = (label, sub, fn) => { const b = el('button', '', u.fp); el('i', '', b, String(u.acts.length + 1)); b.appendChild(document.createTextNode(label)); if (sub) el('small', '', b, sub); b.addEventListener('click', fn); u.acts.push(fn); };
  act('Show the next time you wake after dying', 'It would be your ' + nth(M.deaths + 1) + ' death.' + (isA() ? ' His page lies where you wake.' : M.watch === false ? ' You told him to stay away.' : ' He said he would be standing there.'), wake);
  if (isA()) act('Read the page he left by your bowl', '', () => read(M.deaths));
  act('Play the meeting again', 'As the choices below have it.', () => begin(F.setup));
  const rows = el('div', 'rows', u.fp);
  const row = (label, list, key) => { const r = el('div', 'row', rows); el('span', '', r, label); for (const [v, name] of list) { const b = el('button', F.setup[key] === v ? 'is' : '', r, name); b.addEventListener('click', () => { F.setup = { ...F.setup, [key]: v }; panel(); }); } };
  row('Play it again as someone who told the voice, on the first morning, that they wanted:', WANTS, 'want'); row('Who has died:', DEATHS, 'deaths'); row('And at the two gates:', GATES, 'gates');
  mode('panel');
}
function read(n) {
  const u = page(), pg = F.page = isA() ? pageOf(F.draft, F.M, n) : { text: n + '.', drafted: false, lines: 0, b: true };
  u.sheet.textContent = pg.text;
  u.why.textContent = (pg.b ? 'Draft B says a page lies here and gives it no words yet: the number alone.' : pg.drafted ? '' : 'The draft has no line yet for this answer: the number alone.') + '  (E to put it down)';
  F.reading = true; u.root.classList.add('read');
}
function shut() { F.reading = false; page().root.classList.remove('read'); }

// ---- the flow
const cam = (pos, at, fov, ease) => G.cam.frame(_a.set(...local(pos)), _b.set(...local(at)), fov, ease);
function sitYou() {
  const p = G.player; p.zone = 'vale'; place(p, FEAST_AT[0], FEAST_AT[1], FEAST_AT[2]); p.mode = 'talk'; p.faceTo = null; p.armed = false; p.block = false; p.act = null; p.target = null;
  G.control = false; G.cinematic = true; p.pose = YOURS;
}
/* the meeting, from the top, as `setup` has you: { want, deaths, gates } */
function begin(setup) {
  build(); shut(); mode(''); liftAir(); Talk.close();
  F.setup = { ...setup }; F.M = meeting(setup); F.at = 'open'; F.t = 0; F.closed = false; F.lastTo = undefined;
  table();
}
/* the table shown, and you sat at it */
function table() {
  const s = stage, v = s.varek;
  G.sky.hour = FEAST.hour; sitYou(); G.mouseFree = false;
  s.g.visible = true; for (const o of s.guests) o.rig.root.visible = true; if (v) { v.rig.root.visible = false; v.at = 'away'; v.sat = 0; } s.sheet.visible = false;
  for (const f of s.fires) if (!G.fx.fires.includes(f)) G.fx.fires.push(f); for (const l of s.lamps) if (!G.fx.lamps.includes(l)) G.fx.lamps.push(l);
  if (!s.floor) s.floor = Zones.vale.floor(FEAST.x, FEAST.z, FEAST.hx, FEAST.hz, 0, s.top);
  place(G.player, FEAST_AT[0], FEAST_AT[1], FEAST_AT[2]); G.player.mode = 'talk';
  cam([6.2, 2.7, -6.6], [-0.4, 0.9, 0.6], 46, 0.01);
  fadeTo(0, 1.4);
}
function speak() {
  const tree = treeOf(F.draft, F.M, {
    pick(nid, o) {
      F.lastTo = o.to;
      if (stage.varek.at === 'away') arrive();
      else if (/^\(He stands/.test(o.label)) rise();
      if (o.to === null) F.M.page = isA();
    },
  });
  /* his name stands over what he says once he is at the table, and over nothing before */
  Object.defineProperty(tree, 'name', { get: () => (stage.varek.at === 'away' ? '' : 'Varek') });
  Object.defineProperty(tree, 'title', { get: () => (stage.varek.at === 'away' ? '' : 'A draft, not yet the story') });
  G.talking = true; G.prompt = null; Input.release(); Talk.play(tree, null);
  cam([0.95, 1.5, -2.5], [-0.1, 1.0, 1.4], 44, 1.1); F.at = 'talk';
}
/* he steps off and walks down the air; the talk waits, its panel away, until he has sat */
function arrive() {
  const v = stage.varek, a = local(AIR.from); layAir();
  v.at = 'down'; v.u = 0; v.sat = 0; v.rig.root.visible = true; fresh(v); Object.assign(v.st, { x: a[0], y: a[1], z: a[2], vx: 0, vz: 0 });
  F.at = 'arrive'; F.t = 0; cam([1.5, 1.25, -3.1], [-1.2, 4.2, 9], 50, 1.6);
}
/* his feet are found again where he now is */
const fresh = (v) => { (v.anim.h || v.anim).started = false; };
function rise() { const v = stage.varek; if (v.at === 'sit') { v.at = 'rise'; v.u = 0; if (v.own) v.anim.play('fold'); } }
function leave() {
  const v = stage.varek; F.at = 'leave'; F.t = 0; G.talking = false; sitYou(); G.player.mode = 'talk';
  if (v.at === 'sit') { rise(); v.then = 'off'; } else { v.at = 'off'; v.u = 0; }
  if (!isA()) layAir();
  if (F.M.page) stage.sheet.lay(FEAST.x + 0.3, stage.top + 0.782, FEAST.z - 0.2, 0, false);
  cam([-2.6, 1.9, -4.4], [0.6, 1.3, 3.5], 48, 1.8);
}
function after() { F.at = 'after'; stage.varek.rig.root.visible = false; stage.varek.at = 'gone'; liftAir(); G.mouseFree = true; Input.release(); cam([6.2, 2.7, -6.6], [-0.4, 0.9, 0.6], 46, 2.2); panel(); }
/* the next time you wake after dying: one more death on his count, and you where a death in the vale wakes you */
function wake() {
  if (F.at !== 'after' && F.at !== 'wake') return; shut(); mode('wait'); page().bar.textContent = '…'; F.at = 'dark'; G.mouseFree = false;
  fadeTo(1, 0.6, () => {
    const s = stage, p = G.player, M = F.M, r = REST[S.w.restAt] || REST.crypt, v = s.varek; M.deaths++; F.wakes++; p.pose = null;
    s.g.visible = false; for (const o of s.guests) o.rig.root.visible = false; for (const f of s.fires) { const i = G.fx.fires.indexOf(f); if (i >= 0) G.fx.fires.splice(i, 1); } for (const l of s.lamps) { const i = G.fx.lamps.indexOf(l); if (i >= 0) G.fx.lamps.splice(i, 1); }
    G.hud.bq.length = 0;   /* the jump-in's own banner, which waited while the table hid the HUD, is not for this place */
    G.sky.hour = 8.5; G.cam.release(); p.revive(r[0], r[1], r[2]); place(p, r[0], r[1], r[2]);
    const fx = -Math.sin(r[2]), fz = -Math.cos(r[2]), lies = isA() || M.watch !== false;
    s.sheet.visible = false; if (lies) { const x = r[0] + fx * 2.3 - fz * 1.1, z = r[1] + fz * 2.3 + fx * 1.1; s.sheet.lay(x, Zones.vale.groundAt(x, z, 1e9), z, Math.atan2(x - r[0], z - r[1]) + Math.PI, true); }
    const there = !isA() && M.watch === true; v.rig.root.visible = there; v.at = there ? 'near' : 'gone'; v.sat = 0;
    if (there) { /* in the open before you: the first of a few places that nothing stands in */
      let x = r[0], z = r[1]; for (const off of NEAR.off) { const a = r[2] - off; x = r[0] - Math.sin(a) * NEAR.d; z = r[1] - Math.cos(a) * NEAR.d; if (!Zones.vale.blocked(x, Zones.vale.groundAt(x, z, 1e9) + 1, z, 0.5)) break; }
      Object.assign(v.st, { x, y: Zones.vale.groundAt(x, z, 1e9), z, yaw: Math.atan2(r[0] - x, r[1] - z) + Math.PI, vx: 0, vz: 0 }); fresh(v); }
    F.at = 'wake'; G.cinematic = false; G.talking = false;
    page().bar.innerHTML = 'You wake after your ' + nth(M.deaths) + ' death. <b>N</b>the next time <b>B</b>back to the table';
    mode('wake');
    fadeTo(0, 1.3, () => { if (F.at === 'wake') { G.control = true; Input.capture(); } });
  });
}
function back() { if (F.at !== 'wake') return; shut(); mode(''); F.at = 'dark'; G.control = false; fadeTo(1, 0.5, () => { table(); if (F.M.page) stage.sheet.lay(FEAST.x + 0.3, stage.top + 0.782, FEAST.z - 0.2, 0, false); after(); }); }

export const Feast = {
  FEAST, get state() { return { on: F.on, id: F.id, at: F.at, M: F.M, setup: F.setup, wakes: F.wakes, page: F.page, reading: F.reading, varek: stage && stage.varek ? stage.varek.at : '', unknown }; },
  get ready() { return F.ready; }, get stage() { return stage; }, get his() { return !!his; },
  wake, back, read, shut, begin: (o) => begin({ ...F.setup, ...o }),
  /* a jump-in opens it: which draft, and who you are at the table */
  start(id, setup) {
    F.on = true; F.id = id; F.wakes = 0; F.page = null; F.draft = null; F.setup = { ...setup }; G.feast = this; build(); page();
    begin(setup); F.at = 'load';
    F.ready = Promise.all([loadDraft(id === 'varek-a' ? 'varek-a' : 'varek-b'), hisBody()]).then(([d]) => {
      if (!stage.varek) { stage.varek = varekBody(); stage.varek.at = 'away'; }
      if (F.on && F.id === id) { F.draft = d; if (F.at === 'load') { F.at = 'open'; F.t = 0; } }
    }, (e) => { G.emit('note', String(e.message || e)); });
  },
  /* anything else begins (play.js, `apply`): the stage goes dark and the air is lifted */
  stop() {
    if (!F.on) return; F.on = false; G.feast = null; shut(); mode(''); liftAir();
    if (stage) {
      const s = stage; s.g.visible = false; s.sheet.visible = false; if (s.varek) s.varek.rig.root.visible = false; for (const o of s.guests) o.rig.root.visible = false;
      for (const f of s.fires) { const i = G.fx.fires.indexOf(f); if (i >= 0) G.fx.fires.splice(i, 1); } for (const l of s.lamps) { const i = G.fx.lamps.indexOf(l); if (i >= 0) G.fx.lamps.splice(i, 1); }
      if (s.floor) { const Fl = Zones.vale.floors, i = Fl.indexOf(s.floor); if (i >= 0) Fl.splice(i, 1); s.floor = null; }
    }
    if (Talk.id === 'draft') Talk.close();
    G.mouseFree = false; G.cinematic = false; G.cam.release(); if (G.player) G.player.pose = null;
  },
  update(dt) {
    if (!F.on || !stage) return; const s = stage, p = G.player, v = s.varek, table = s.g.visible; F.t += dt;
    if (F.closed) { F.closed = false; if (F.at === 'talk' || F.at === 'arrive') { if (F.lastTo === null && v.at !== 'away') leave(); else begin(F.setup); } }
    if (table) {
      /* you, held at the table whatever else would move you, and seated */
      if (F.at !== 'dark') { p.pos.set(FEAST_AT[0], s.top, FEAST_AT[1]); p.vel.set(0, 0, 0); p.yaw = dampAngle(p.yaw, Math.PI, 8, dt); p.mode = 'talk'; G.control = false; G.cinematic = true; }
      seat(p.anim.rig, p.scale || 1, 1);
      for (const o of s.guests) {
        o.glance -= dt; if (o.glance < -1.3) o.glance = 7 + ((o.st.x * 7.3) % 5 + 5) % 5;
        /* they keep glancing up at the sky (draft A); and nobody looks at him */
        o.st.gesture = o.eat; o.st.look = o.glance < 0 && F.M && F.M.gates ? _a.set(o.st.x + o.side * -1, s.top + 9, o.st.z + o.side * -6) : null;
        o.anim.update(dt, o.st); seat(o.rig, o.scale, 1);
      }
    }
    if (F.at === 'open' && F.draft && F.t > 2.6) speak();
    if (F.at === 'arrive') G.hud.talk.classList.remove('on');
    // ---- him
    if (!v) return; const st = v.st;
    if (v.at === 'down' || v.at === 'off') {
      const up = v.at === 'off', a = local(AIR.from), b = local(AIR.to), c = local(AIR.bench);
      /* down: along the air to the flags, then to the bench. Off: by the flags and out past the lamps (A), or back up
         the air the way he came (B) */
      const way = up ? (isA() ? [c, local([2.2, 0, 4.2]), local([3.4, 0, 6.6]), local([4.5, -1.2, 12])] : [c, b, a]) : [a, b, c];
      const len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]));
      v.u = Math.min(len[len.length - 1], v.u + AIR.pace * (up && !isA() ? 1 : 0.9) * dt);
      let i = 1; while (i < way.length - 1 && v.u > len[i]) i++;
      const k = (v.u - len[i - 1]) / Math.max(len[i] - len[i - 1], 1e-3), dx = way[i][0] - way[i - 1][0], dz = way[i][2] - way[i - 1][2], l = Math.hypot(dx, dz) || 1, sp = v.u < len[len.length - 1] ? AIR.pace * 0.9 : 0;
      st.x = lerp(way[i - 1][0], way[i][0], k); st.z = lerp(way[i - 1][2], way[i][2], k); st.y = lerp(way[i - 1][1], way[i][1], k);
      st.yaw = dampAngle(st.yaw, Math.atan2(-dx, -dz), 6, dt); st.vx = dx / l * sp; st.vz = dz / l * sp;
      if (v.u >= len[len.length - 1]) { if (up) { v.at = 'gone'; v.rig.root.visible = false; } else { v.at = 'sitting'; v.u = 0; } }
    } else if (v.at === 'sitting') {
      /* he turns to you and sits: back onto the bench, where the others have left him room */
      v.u += dt / AIR.sit; const k = smooth(0, 1, v.u), c = local(AIR.bench); st.vx = st.vz = 0; st.yaw = dampAngle(st.yaw, 0, 9, dt);
      st.z = lerp(c[2], FEAST.z + FEAST.seat, k); st.x = lerp(c[0], FEAST.x, k); st.y = s.top; v.sat = k;
      if (v.u >= 1) { v.at = 'sit'; v.sat = 1; if (v.own) v.anim.play('read'); if (F.at === 'arrive') { F.at = 'talk'; cam([1.3, 1.5, -1.95], [0.1, 0.6, 0.8], 43, 1.2); if (Talk.view) G.hud.showTalk(Talk.view); } }
    } else if (v.at === 'rise') {
      v.u += dt / AIR.sit; const k = smooth(0, 1, v.u), c = local(AIR.bench); st.z = lerp(FEAST.z + FEAST.seat, c[2], k); v.sat = 1 - k;
      if (v.u >= 1) { v.sat = 0; v.at = v.then || 'stood'; v.then = null; v.u = 0; }
    } else if (v.at === 'near') {
      /* where you wake: he stands and watches, and turns as you move. He does not speak there */
      st.yaw = dampAngle(st.yaw, Math.atan2(st.x - p.pos.x, st.z - p.pos.z), 3, dt);
    }
    if (v.rig.root.visible) {
      const drop = 0.98 - SEAT.hip / v.scale;
      st.look = v.at === 'sit' || v.at === 'stood' || v.at === 'near' || v.at === 'sitting' ? p.headPos(_b) : null;
      /* his own body sits by itself and has its own hands; the stand-in is sat as the guests are */
      if (v.own) { st.pose = v.sat > 0.5 ? 'sit' : 'stand'; v.anim.update(dt, st); }
      else { st.gesture = v.at === 'sit' ? (v.hands || (v.hands = writes(drop, v.scale))) : null; v.anim.update(dt, st); seat(v.rig, v.scale, v.sat); }
    }
    if (F.at === 'arrive' && G.cam.cut) { G.cam.cut.at.set(lerp(st.x, FEAST.x, 0.25), st.y + 1.2, lerp(st.z, FEAST.z, 0.25)); }
    if (F.at === 'leave') { if (G.cam.cut && v.rig.root.visible) G.cam.cut.at.set(st.x, st.y + 1.2, st.z); if (F.t > 6.5 || (v.at === 'gone' && F.t > 3)) after(); }
    // ---- where you wake: the page is yours to read
    if (F.at === 'wake') {
      const sh = s.sheet, near = sh.visible && !F.reading && G.control && Math.hypot(sh.position.x - p.pos.x, sh.position.z - p.pos.z) < 2.2;
      if (F.reading) { if (Input.pressed('interact')) shut(); }
      else if (near) { G.prompt = { type: 'feast', label: 'Read the page' }; if (Input.pressed('interact')) read(F.M.deaths); }
    }
  },
};
G.on('talkClose', () => { if (F.on) F.closed = true; });
G.Feast = Feast;
