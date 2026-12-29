/* global THREE */
/* Who works in the iron mine (Session 4015): two at the iron face, one who pushes the tub between the face and the cage, the woman at the bench, who breaks adamant into what one asks
   for, and the captains' man at the winch, who lets no stranger at the weight (`leave`, mark-mine-works.js; Session 4053). Those two are spoken to, and one at the face. Their lines are drafts. Nothing of them is saved; they are at it whatever the hour, because it is always night down here */
import { G } from '../game/ctx.js';
import { Actor } from '../actors/actor.js';
import { heldItem } from '../actors/rig.js';
import { person } from '../actors/people.js';
import { HumanAnim } from '../actors/anim.js';
import { LANDS } from '../actors/hammering.js';
import { TALK, Talk } from '../game/quests.js';
import { startTalk } from '../game/play.js';
import { trades } from '../game/trade.js';
import { S, ITEMS, count, take, give, pay } from '../game/state.js';
import { STEPS } from '../game/metals.js';
import { Zones } from './collide.js';
import { Mesher } from './kit.js';
import { dampAngle, rng } from '../core/util.js';
import * as P from './mark-mine-plan.js';
import { bred } from './markmen.js';
import { tub } from './mark-mine-hall.js';
import { leave } from './mark-mine-works.js';
import { awake } from './mark-stones-plan.js';
import './mark-mine-sounds.js';

const _a = new THREE.Vector3(), LEVEL = STEPS.find((s) => s.id === 'adamant').level;
const HIDE = { sleeve: 0x6a5a48, trousers: 0x2e2a28, boots: 0x1f1814, leather: 0x3a2a1c, trim: 0x3a3028, skirt: 'tunic' };
const WHO = [
  { id: 'hew0', x: -31.2, z: 15.2, yaw: Math.PI / 2, tool: 'hammer', look: { ...HIDE, tunic: 0x4a4440, skin: 0xb88660, hair: 0x5a3a1e, hairStyle: 'short', beard: 0x5a3a1e, bulk: 1.12, faceSeed: 11 } },
  { id: 'hew1', x: -28.2, z: 19.2, yaw: Math.PI / 2 - 0.2, tool: 'hammer', look: { ...HIDE, tunic: 0x5a4434, skin: 0xc9966f, hair: 0x8a5a2a, hairStyle: 'tail', bulk: 1, woman: true, faceSeed: 12 } },
  { id: 'tub', x: -20, z: P.RAIL, walks: [-26.5, -5], look: { ...HIDE, tunic: 0x3e4a4e, skin: 0xd0a482, hair: 0x2a1c14, hairStyle: 'short', bulk: 0.96, faceSeed: 13 } },
  { id: 'breaker', x: P.BENCH.x - 0.3, z: P.BENCH.z + 0.95, yaw: 0, tool: 'hammer', bench: true, name: 'The breaker', title: 'At the bench', look: { ...HIDE, tunic: 0x2c4a40, apron: 0x33271c, sleeve: 0x7a6a52, skin: 0xc09070, hair: 0xb8b4aa, hairStyle: 'bun', woman: true, bulk: 1.06, shoulders: 1.08, faceSeed: 14 } },
  { id: 'guard', ...P.GUARD, y: P.SHELF + 0.06, tool: 'ironaxe', off: 'shield', post: true, name: 'The captains’ man', title: 'At the winch', look: { ...HIDE, tunic: 0x26303a, sleeve: 0x2c2f30, armour: 0x43464b, mantle: 0x4a3324, helm: 'nasal', helmC: 0x6a6e72, helmTrim: 0x35383d, skin: 0xb98a68, hair: 0x3c2a1e, beard: 0x3c2a1e, beardFull: true, hairStyle: 'short', bulk: 1.18, shoulders: 1.12, faceSeed: 15 } },
];
const MARK = [0.16, 1.04, -0.87];
class Miner extends Actor {
  constructor(o, g) {
    const own = bred('mine:' + o.id, o.look, o.id === 'breaker' ? { grey: true } : {});   /* (their height, build and colouring are a Markman's; Session 4063) */
    super({ id: 'mark:mine:' + o.id, team: 'folk', name: o.name || '', zone: P.ID, x: o.x, z: o.z, hp: 999, scale: own.scale });
    this.o = o; this.title = o.title || ''; this.turns = rng('walk:mine:' + o.id); this.yaw = o.yaw || 0; this.rig = person(own.look, { id: 'mark-mine-' + o.id, ...own.o }); this.anim = new HumanAnim(this.rig, { scale: this.scale, r: this.turns }); if (o.tool) this.anim.hold(heldItem(o.tool), o.off ? heldItem(o.off) : null);
    G.scene.add(this.rig.root); this.k = 0; this.way = 1; this.rest = 0; this.beat = 0;
    if (o.walks) { const M = new Mesher(4040); tub(M, null, 0, 0, 0, 0, true); this.tub = M.mesh('mark:mine:tub'); this.tub.matrixAutoUpdate = true; g.add(this.tub); this.stop = Zones[P.ID].circle(o.x, o.z, 0.72, -1, 0.95); }
  }
  update(dt) {
    if (G.zone !== P.ID) { this.rig.root.visible = false; return; } this.rig.root.visible = true;
    const p = G.player, pos = this.pos, o = this.o, d = this.dist(p), s = this.st; let vx = 0, gesture = o.post ? null : o.tool ? 'hammer' : null, look = null;
    if (o.walks) {
      const ahead = pos.x + this.way * 1.25, close = !p.dead && Math.abs(p.pos.z - pos.z) < 1.3 && (p.pos.x - pos.x) * this.way > 0 && Math.abs(p.pos.x - ahead) < 1.9 && p.pos.y < 2;
      if (this.rest > 0) { this.rest -= dt; } else if (!close) { vx = this.way * 0.95; pos.x += vx * dt; if ((pos.x - o.walks[this.way > 0 ? 1 : 0]) * this.way > 0) { this.way *= -1; this.rest = 5; } }
      this.yaw = dampAngle(this.yaw, this.way > 0 ? -Math.PI / 2 : Math.PI / 2, 4, dt); const tx = pos.x + (this.rest > 0 ? -this.way : this.way) * 1.25; if (Math.abs(this.tub.position.x - tx) > 1.4 && this.rest <= 0) this.tx = tx; this.tub.position.set(this.tx = this.rest > 0 ? (this.tx ?? tx) : this.slide(tx, dt), 0, P.RAIL); this.stop.x = this.tub.position.x; if (vx) gesture = push;
    } else if (o.post) { const by = !p.dead && d < 6.5 && Math.abs(p.pos.y - o.y) < 2; if (by) look = p.headPos(_a); this.yaw = dampAngle(this.yaw, by && d < 4.5 ? Math.atan2(-(p.pos.x - pos.x), -(p.pos.z - pos.z)) : o.yaw, 3, dt);
    } else if (d < 3.4 && !p.dead) { look = p.headPos(_a); if (o.bench) { gesture = null; } }
    pos.y = o.y || 0; if (d < 0.8 && !p.dead && Math.abs(p.pos.y - pos.y) < 2) { const k = (0.8 - d) / (d || 1); p.pos.x += (p.pos.x - pos.x) * k; p.pos.z += (p.pos.z - pos.z) * k; }
    s.x = pos.x; s.y = pos.y; s.z = pos.z; s.yaw = this.yaw; s.vx = vx; s.vz = 0; s.vy = 0; s.mode = 'move'; s.u = 0; s.armed = !!o.post || (!!o.tool && !!gesture); s.block = false; s.action = null; s.gesture = gesture === 'hammer' && this.anim.draw < 1 ? null : gesture; s.look = look; s.mark = gesture === 'hammer' ? MARK : null;
    this.anim.update(dt, s);
    if (s.gesture === 'hammer') { const k = (this.anim.t * 0.9) % 1; if (this.beat < LANDS && k >= LANDS && G.sound && d < 30) G.sound.play(o.bench ? 'mm_flake' : 'mm_pick', { at: { x: pos.x, y: 1, z: pos.z }, vol: o.bench ? 0.5 : 0.8 }); this.beat = k; }
  }
  /* the tub goes round to his other side as he turns: he lets it by, walks round it and leans on its far end */
  slide(tx, dt) { const x = this.tx ?? tx, d = tx - x; return Math.abs(d) < 0.02 ? tx : x + Math.sign(d) * Math.min(Math.abs(d), dt * 2.4); }
}
const push = (Q) => { Q.rw = 1; Q.lw = 1; Q.rh.set(0.24, 0.98, -0.42); Q.lh.set(-0.24, 0.98, -0.42); Q.rd.set(0, 0.2, -1); };
export const crew = [];
export function* folk(g) { for (const o of WHO) { crew.push(new Miner(o, g)); yield; } G.actors.push(...crew); }

/* ---------------- what she makes ---------------- */
/* a piece's price: so many shards, so much gold. The dearest things there are (his note, 29 Dec 2026: "way more expensive"; Session 4053): ten times the first draft's. A sword is a horse and a half, and a whole set
   with sword and shield 10,800. Nobody makes one to sell: what a shop gives is under it (`WORTH`, game/metals.js) */
export const PRICE = { sword: [3, 1800], greatsword: [4, 2600], axe: [3, 1800], mace: [3, 1800], dagger: [2, 1200], bow: [2, 1800], staff: [2, 1800], wand: [2, 1200], shield: [3, 2000], plate: [4, 2800], helm: [2, 1600], gauntlets: [2, 1200], greaves: [2, 1400] };
const SHARD = 'adamant_shard', word = (n) => ['no', 'one', 'two', 'three', 'four'][n];
let last = null;
export function make(kind) { const [n, gold] = PRICE[kind]; if (S.c.level < LEVEL || count(SHARD) < n || S.c.gold < gold) return false; take(SHARD, n); pay(gold); give('adamant_' + kind); G.sound && G.sound.play('mm_flake', { at: G.player.pos }); last = kind; return true; }
const refused = () => !leave() || S.c.level < LEVEL;
const row = (kind) => [ITEMS['adamant_' + kind].name.replace('Adamant ', '') + `: ${word(PRICE[kind][0])} shards, ${PRICE[kind][1].toLocaleString('en-GB')} gold.`, () => { if (count(SHARD) < PRICE[kind][0]) return 'few'; if (S.c.gold < PRICE[kind][1]) return 'poor'; make(kind); return 'made'; }];
const back = ['Something else.', 'choose'], bye = ['That’s all.', null];
/* THE GREEN METAL IS THE CAPTAINS' (his note, 29 Dec 2026: "the breaker still implies that you can just take the adamant willy-nilly"; Session 4092). Without their leave (`leave`, mark-mine-works.js) she makes nothing for anybody and
   is sorry for it, and says whose word it is; how it is had is his to say (#3630), and no line hints at it */
TALK.mark_breaker = { name: 'The breaker', title: 'At the bench', root: () => (S.c.met.mark_breaker ? 'hub' : 'first'), nodes: {
  first: ['Mind your feet. Green ones cut through a boot.\n\nYou’re not from the mine, so I’ll say it once. When it knocks three times, move. Whoever’s knocking, they mean it kindly.', [['What is that out there?', 'blade'], ['What do you make here?', 'work'], ['I’ll mind my feet.', null]]],
  blade: ['Adamant. Nobody’s found the end of it. We dug down round it for iron, my grandmother’s lot did, and it just kept going.\n\nThe iron’s ours to dig. The adamant’s the captains’, all of it, down to the dust.', [['How do you break it?', 'how'], ['What do you make here?', 'work'], bye]],
  how: ['Fire does nothing to it, so you don’t forge it. You break it. There’s a weight hung over the big blade, on the second ledge. The captains say when it’s dropped. Three bits come off, on a good day, and every one gets picked up, weighed and counted.\n\nThen the whole roof starts knocking. That’s the part people don’t like. You get three bits in a day and no more. After that it only rings.', [['What do you make with them?', 'work'], bye]],
  work: [() => (leave() && S.c.level >= LEVEL ? 'The captains say I may work for you, so I may. Blade, bow, a hat. Bring me the bits and I’ll weigh them. I knock off what isn’t it, and the dust goes back to the captains.' : leave() ? `The captains say I may work for you. I say not yet. It cuts whoever’s holding it, if they’re not used to holding things. Come back at level ${LEVEL} and we’ll see.` : 'Whatever the captains ask for. Blades, helms. They weigh the adamant when they bring it to me, and they weigh it again when I’ve done. If there’s a crumb missing, I lose a hand. I’ve only got the two.\n\nSo I can’t make you anything. I’m sorry. I’d like to. It’s not mine to say yes. It’s theirs.'), [['Make me something.', 'choose', () => leave() && S.c.level >= LEVEL], ['How do you break adamant?', 'how'], ['Is there another way out?', 'out'], bye]],
  out: ['Back up in the cage, same as you came. Or there’s the hole at the very bottom. They broke through into a room down there, all square stone. None of us cut it. There’s a stair in it that goes up to the hillside.\n\nWe don’t use it. There was somebody in there. It took us one night to shut it, and nobody’s asked to go back and make it neater.', [['Make me something.', 'choose', () => leave() && S.c.level >= LEVEL], bye]],
  hub: [() => { const n = count(SHARD); return n && !leave() ? `That’s adamant you’ve got on you. I can hear it. They count that. Put it back where it fell, and I never saw you.` : n ? `You’ve got ${n === 1 ? 'one' : n > 4 ? 'a good few' : word(n)} ${n === 1 ? 'bit' : 'bits'} on you. I can hear ${n === 1 ? 'it' : 'them'}.` : 'Mind your feet.'; }, [['Make me something.', 'choose', () => leave() && S.c.level >= LEVEL], ['Would you make something for me?', 'work', () => refused()], ['What’s the old stone on the sledge?', 'stone'], ['How do you break adamant?', 'how'], ['Is there another way out?', 'out'], bye]],
  stone: [() => (awake() ? 'We call that one the Lodger. It was here before the mine was. There was always a bit of light in the writing, and you got used to that. Now the whole stone’s lit up, and it hums. I don’t sit with my back to it any more.' : 'We call that one the Lodger. It was here before the mine was, and it’s never paid. When the first tunnel fell in, they roped it to a sledge and ran it at the rock. The rock didn’t move. The Lodger didn’t get a scratch.'), [['What’s it for?', 'use'], bye]],
  use: ['Nobody knows. Ask anybody down here, and they’ll tell you nobody knows, and then they’ll tell you what they think.', [bye]],
  choose: ['What’s it to be?', [['Something with an edge.', 'edge'], ['Something heavy.', 'heavy'], ['A bow, a staff or a wand.', 'far'], ['Something to wear.', 'wear'], bye]],
  edge: ['Long, short, or stupid?', [row('sword'), row('dagger'), row('greatsword'), back]],
  heavy: ['That I can do with my eyes shut. I have done.', [row('axe'), row('mace'), row('shield'), back]],
  far: ['I only do the green bits. The rest’s pine and patience.', [row('bow'), row('staff'), row('wand'), back]],
  wear: ['Don’t scratch your nose in it.', [row('plate'), row('helm'), row('gauntlets'), row('greaves'), back]],
  few: ['You’re short. I can’t make up the rest out of the captains’ bits, so don’t look at them.', [['Something smaller, then.', 'choose'], bye]],
  poor: ['Bits, yes. Money, no.', [['Something cheaper, then.', 'choose'], bye]],
  made: [() => `There. One ${last ? ITEMS['adamant_' + last].name.replace('Adamant ', '').toLowerCase() : 'piece'}. Don’t test it on your thumb. Everybody tests it on their thumb.`, [['Make me another.', 'choose'], ['Thank you.', null]]],
} };
/* what she makes is told by her, not on a page: the key goes to her list (Session 4090) */
trades('mark_breaker', { word: 'Trade', node: 'choose', why: () => (S.c.level >= LEVEL ? '' : `at level ${LEVEL}`), open: () => { const b = crew.find((c) => c.o.bench); if (b) { startTalk('mark_breaker', b); Talk.go('choose'); } } });
export const askSpot = () => ({ id: 'mark:mine:breaker', trade: () => G.trade.of('mark_breaker'), x: P.BENCH.x - 0.3, z: P.BENCH.z - 1.2, y: 0, r: 1.8, label: 'Talk to the breaker', act: () => { const b = crew.find((c) => c.o.bench); if (b) startTalk('mark_breaker', b); } });

/* THE OLD STONE on the gallery's sledge (mark-stones-tunnel.js) has a name down here, and three of them have a line about it (his note, 29 Dec 2026: "There's also an Old Stone, but no one mentions that?"; Session 4092).
   They know that it was there before the mine, that no pick has marked it, and that it hummed once; not what it is for. What each says changes when it wakes (`awake`, mark-stones-plan.js). Drafts, as all of these are */
const LODGER = ['What’s the old stone on the sledge?', 'stone'];
/* one of the two at the iron face (Session 4092) */
TALK.mark_hewer = { name: 'A miner', title: 'At the iron', root: () => 'first', nodes: {
  first: ['Iron. That’s all we hit. Touch the green stuff, and you go up in the cage and you don’t come back down.', [LODGER, ['I’ll leave you to it.', null]]],
  stone: [() => (awake() ? 'The Lodger. My grandfather heard it hum once. Everybody laughed at him, all his life. Now it hums all day long, and we’ve all heard it. He’d have been unbearable.' : 'The Lodger. My grandfather heard it hum once, on his own down here, at the end of a shift. He went up in the cage and kept goats after that.'), [['I’ll leave you to it.', null]]],
} };
export const hewSpot = () => ({ id: 'mark:mine:hewer', x: -30.2, z: 14.9, y: 0, r: 1.5, label: 'Talk to the miner', act: () => { const b = crew.find((c) => c.o.id === 'hew0'); if (b) startTalk('mark_hewer', b); } });

/* the captains' man (Session 4053). One line, a draft; and another for one who has their leave */
TALK.mark_winch = { name: 'The captains’ man', title: 'At the winch', root: () => (leave() ? 'may' : 'no'), nodes: {
  no: ['No. The weight’s the captains’. So is the adamant, and every bit that comes off it. I count them. I don’t know you, and nor do the captains.', [LODGER, ['All right.', null]]],
  may: ['They say you may. Stand clear of the rope.', [['I will.', null], LODGER]],
  stone: [() => (awake() ? 'That’s the Lodger. It was here before the mine. All it ever did was glow a bit. Now it’s humming, and I’ve been told to watch that as well. Nobody’s told me what I do if it moves.' : 'That’s the Lodger. It was here before the mine. Every man who’s worked down here has had a go at it with a pick, and there’s not a mark on it. That one I don’t have to count.'), [['All right.', null]]],
} };
export const stopped = () => { const b = crew.find((c) => c.o.post); if (b) startTalk('mark_winch', b); };
export const guardSpot = () => ({ id: 'mark:mine:guard', x: P.GUARD.x + 0.5, z: P.GUARD.z - 0.8, y: P.SHELF, r: 1.5, label: 'Talk to the captains’ man', act: stopped });
