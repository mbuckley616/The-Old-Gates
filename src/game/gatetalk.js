/* global THREE */
// Who is standing there when a great gate has given its power (Session 3932). Michael, 28 Dec 2026, on #3486: "I think Varek should appear either way, and react positively or negatively
// based on the choice, and try to sway the player to change their mind / do it differently next time. He should also react in some way that expresses a deeper interest in the player".
//
//   he comes      as the moment ends and you have your hands and your view back (game/sealmoment.js), where he stood in what the touch showed you. Until he has been heard the seal offers nothing
//                 more, and a game left in the middle finds him still standing there.
//   he talks      when you speak to him; when you go past him, for he is in front of you again; or when you swing at him, which is one of his answers and not a fight. It is the
//                 game's own talk, with the view on his face. The words are the gate's own, in a file of words only (varek-gate-words.js for the wind), held to a page Michael can change.
//   he goes       once he has said his last line: for a second the place is seen as the touch showed it, all of it written but him; and then he is not in it.
//   gone back to  each way once: one line. After that he does not come.
//   kept          `S.c.stranger[gate]`: { how, done, ans: ['m1:0', …], back: ['take', …] }. What you answered is for a later talk to read (docs/story/varek-first-meeting.md), and nothing reads it yet.
//
// A gate brings `{ words, at: [x, y, z], yaw, past: (p, him) => bool }` to `stranger(id, …)`; docs/design/the-seal.md has the whole list.
import { G, say } from './ctx.js';
import { S, count } from './state.js';
import { Talk } from './quests.js';
import { sitter } from './sitters.js';
import { startTalk, addSpot, spotOf } from './play.js';
import { gateOf } from './sealgates.js';
import { VAREK_WIND } from './varek-gate-words.js';
import { Varek } from '../actors/varek.js';

const V3 = THREE.Vector3, ramp = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, _a = new V3(), _b = new V3();
const rec = (id) => (S.c.stranger || {})[id] || null;
const change = (id, fn) => { const T = S.c.stranger || (S.c.stranger = {}), r = T[id] || (T[id] = { how: gateOf(id), done: false, ans: [], back: [] }); fn(r); };
/* going, in seconds: the hand up, the place seen, he out of it, and the place itself again */
const GO = { open: 0.7, out: 2.0, over: 3.1, wide: 6.5 };

export const Stranger = {
  gates: {}, id: null, him: null, t: -1, at: null, talking: false, said: false, lens: null /* what a touch shows, handed over by the seal: (x, y, z, how wide, how dark about him) or nothing */,
  add(id, row) {
    const me = this, ends = new Set(Object.keys(row.words.nodes).filter((n) => row.words.nodes[n].opts.every((o) => o[1] === null))), does = {}, picks = {};
    for (const n of ends) does[n] = () => { me.said = true; };
    for (const n in row.words.nodes) row.words.nodes[n].opts.forEach((o, i) => { picks[n + ': ' + i] = () => change(id, (r) => { r.ans.push(n + ':' + i); if (r.ans.length > 40) r.ans.shift(); }); });
    const first = () => !(rec(id) && rec(id).done), how = () => gateOf(id), means = {
      'You mended it': (to) => how() === 'mend' && (first() || to === 'm2'), 'You took its light': (to) => how() === 'take' && (first() || to === 't2'),
      'You have given back what you took: once': () => !first() && how() === 'mend', 'You have taken what you had mended: once': () => !first() && how() === 'take',
      'You let go of it before you took it': () => me.loosed === id, 'Your hands are empty': () => !S.c.equip.weapon,
    }, used = new Set([...row.words.starts.map((s) => s[0]), ...Object.values(row.words.nodes).flatMap((n) => [...(n.tell || []).map((r) => r[0]), ...n.say.map((r) => r[0]), ...n.opts.map((o) => o[2])])]);
    const T = sitter('stranger-' + id, { words: row.words, when: Object.fromEntries(Object.entries(means).filter(([k]) => used.has(k))), does, picks }), root = T.root; T.root = () => me.at || root();
    this.gates[id] = row;
  },
  /* whether he has something to say at this gate, as things stand */
  due(id) { const how = gateOf(id), r = rec(id); return !!this.gates[id] && !!how && (!r || !r.done || (r.how !== how && !r.back.includes(how))); },
  here(id) { return this.due(id) || (this.t >= 0 && this.id === id); },

  /* every frame at the gate, once its moment is over */
  update(dt, id) {
    const p = G.player; if (this.him && (this.id !== id || !G.actors.includes(this.him))) this.away(); if (this.t >= 0) { this.go(dt); return; } if (!this.due(id)) { if (this.him) this.away(); return; }
    if (!this.him) this.stand(id); const h = this.him, row = this.gates[id]; if (this.talking || !G.control || p.dead || G.paused || G.talking) return;
    const d = h.dist(p);
    if (d < 5.5 && p.armed && p.act && p.act.def && (p.act.def.hit || p.act.def.shot)) { p.act = null; p.armed = false; this.at = 'draw'; this.speak(); }   /* struck at */
    else if (row.past(p.pos, h.pos) && p.grounded) { this.near(2.3); this.speak(); }   /* walked past: he is before you again */
  },
  stand(id, to) {
    const row = this.gates[id], [x, y, z, yaw = row.yaw] = to || row.at; this.id = id; this.t = -1; this.at = null; this.said = this.talking = false;
    const h = (this.him = new Varek({ x, y, z, yaw, zone: row.zone })); h.id = 'stranger'; h.name = 'The stranger'; h.title = ''; h.quiet = true; G.actors.push(h);
    const s = spotOf('stranger') || addSpot({ id: 'stranger', r: 3.6, label: 'Talk', when: () => !!this.him && this.t < 0 && !this.talking, act: () => this.speak() }); s.zone = row.zone; s.x = x; s.z = z; s.y = y;
  },
  /* before you, so many metres off, wherever you face: he is not seen to come */
  near(d) { const p = G.player, yaw = p.yaw, at = this.at, id = this.id; this.away(); this.stand(id, [p.pos.x - Math.sin(yaw) * d, p.pos.y, p.pos.z - Math.cos(yaw) * d, yaw + Math.PI]); this.at = at; say('seal_look', this.him.pos, 0.5); },
  speak() {
    const p = G.player, h = this.him; if (!h || this.talking || this.t >= 0) return; this.talking = true; this.said = false; h.yaw = h.yawTo(p); startTalk('stranger-' + this.id, h);
    /* in on his face: past your shoulder, a little under his eyes, and his head over the page (Session 3806 has the new bodies' own) */
    const dx = h.pos.x - p.pos.x, dz = h.pos.z - p.pos.z, l = Math.hypot(dx, dz) || 1, fx = dx / l, fz = dz / l, near = Math.min(1.75, l - 0.5), y = h.pos.y + 2.2;
    _a.set(h.pos.x - fx * near + fz * 0.55, y - 0.25, h.pos.z - fz * near - fx * 0.55); _b.set(h.pos.x, y - 0.3, h.pos.z); G.cam.frame(_a, _b, 40, 0.9);
  },
  closed() {
    if (!this.talking) return; this.talking = false; if (!this.him) return; if (!this.said) { this.at = Talk.nid; return; }   /* (a talk broken off is taken up where it was) */
    const id = this.id, how = gateOf(id); change(id, (r) => { if (r.done) r.back.push(how); r.done = true; r.how = how; }); this.at = null; this.t = 0; this.him.anim.play('palm'); G.emit('save');
  },
  go(dt) {
    const h = this.him, was = this.t, t = (this.t += dt); if (!h) { this.t = -1; return; } if (was < GO.open && t >= GO.open) say('seal_gone', h.pos);
    const wide = GO.wide * ramp(t, GO.open, GO.open + 0.8) * (1 - ramp(t, GO.out, GO.over)); if (this.lens) this.lens(h.pos.x, h.pos.y, h.pos.z, wide); if (t >= GO.out - 0.1) { h.rig.root.visible = false; if (h.anim.rags) h.anim.rags.mesh.visible = false; h.zone = 'gone'; }
    if (t >= GO.over) this.away();
  },
  /* put away, and nothing of him left */
  away() { const h = this.him; if (this.lens) this.lens(); if (this.talking && Talk.id) { this.talking = false; Talk.close(); } this.talking = false; this.t = -1; this.him = null; this.at = null; if (!h) return; const i = G.actors.indexOf(h); if (i >= 0) G.actors.splice(i, 1); h.dispose(); },
  loosed: null,
};
G.on('talkClose', () => Stranger.closed());
G.Stranger = Stranger;

/* the wind's: on the keeper's ground, between the seal and the way out */
Stranger.add('gaoth', { words: VAREK_WIND, zone: 'gate', at: [0.35, 0.02, -243.6], yaw: 0, past: (p, h) => p.z > h.z + 1.6 && p.z < -190 });
