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
import { startTalk, after } from '../game/play.js';
import { trades } from '../game/trade.js';
import { S, ITEMS, count, take, give, pay } from '../game/state.js';
import { STEPS } from '../game/metals.js';
import { Zones } from './collide.js';
import { Mesher } from './kit.js';
import { damp, dampAngle, rng } from '../core/util.js';
import * as P from './mark-mine-plan.js';
import { bred } from './markmen.js';
import { tub } from './mark-mine-hall.js';
import * as C from './mark-captains.js';
import { HERS, holding, begin, Anvil } from './mark-anvil.js';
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
    if (o.bench) this.lends(s, dt);
    this.anim.update(dt, s);
    if (s.gesture === 'hammer') { const k = (this.anim.t * 0.9) % 1; if (this.beat < LANDS && k >= LANDS && G.sound && d < 30) G.sound.play(o.bench ? 'mm_flake' : 'mm_pick', { at: { x: pos.x, y: 1, z: pos.z }, vol: o.bench ? 0.5 : 0.8 }); this.beat = k; }
  }
  /* while you strike: her hammer is in your hand, and she has come up to the bench and holds the chisel (mark-anvil.js) */
  lends(s, dt) {
    const on = Anvil.on; if (on !== !!this.lent) { this.lent = on; this.anim.hold(on ? null : heldItem(this.o.tool), null); if (this.anim.case) this.anim.case.visible = !on; }
    this.near = damp(this.near || 0, on ? 1 : 0, on ? 9 : 4, dt); this.has = damp(this.has || 0, holding() ? 1 : 0, 9, dt); this.pos.z = s.z = this.o.z + (HERS.z - this.o.z) * this.near; if (!on && this.near < 0.02) return;
    s.armed = false; s.gesture = (Q) => { const k = this.has, h = HERS.hand; Q.rw = k; Q.rh.set(h[0] + 0.1 * (1 - k), h[1] - 0.2 * (1 - k), h[2] + 0.25 * (1 - k)); Q.lean = 0.12 + (HERS.lean - 0.12) * k; Q.head = -0.45; };
  }
  /* the tub goes round to his other side as he turns: he lets it by, walks round it and leans on its far end */
  slide(tx, dt) { const x = this.tx ?? tx, d = tx - x; return Math.abs(d) < 0.02 ? tx : x + Math.sign(d) * Math.min(Math.abs(d), dt * 2.4); }
}
const push = (Q) => { Q.rw = 1; Q.lw = 1; Q.rh.set(0.24, 0.98, -0.42); Q.lh.set(-0.24, 0.98, -0.42); Q.rd.set(0, 0.2, -1); };
export const crew = [];
export function* folk(g) { for (const o of WHO) { crew.push(new Miner(o, g)); yield; } G.actors.push(...crew); }

/* ---------------- what she makes ---------------- */
/* a piece's price in gold, paid when it is made. The dearest things there are (his note, 29 Dec 2026: "way more expensive"; Session 4053): ten times the first draft's. A sword is a horse and a half, and a whole set
   with sword and shield 10,800. Nobody makes one to sell: what a shop gives is under it (`WORTH`, game/metals.js). And each is ONE captain's token and ONE shard (his A on #3630; Session 4103), struck by you (mark-anvil.js).
   A shard that breaks costs `ANOTHER`, and never another captain */
export const PRICE = { sword: 1800, greatsword: 2600, greataxe: 2600, maul: 2600, axe: 1800, mace: 1800, dagger: 1200, bow: 1800, staff: 1800, wand: 1200, shield: 2000, plate: 2800, helm: 1600, gauntlets: 1200, greaves: 1400 }, ANOTHER = 400;
const SHARD = 'adamant_shard', gold = (n) => n.toLocaleString('en-GB') + ' gold', named = (k) => ITEMS['adamant_' + k].name.replace('Adamant ', '').toLowerCase(), many = (k) => (k === 'gauntlets' || k === 'greaves'), a = (k) => (many(k) ? 'your ' : k === 'axe' ? 'an ' : 'a ') + named(k);
let last = 'sword', next = null, glass = false;
/* struck and whole: the token is spent, the shard is gone into it, and she is paid */
export function make(kind) { const n = PRICE[kind]; if (S.c.level < LEVEL || !C.tokens().length || count(SHARD) < 1 || S.c.gold < n) return false; take(SHARD, 1); pay(n); C.spend(kind); give('adamant_' + kind); last = kind; G.emit('save'); return true; }
export function broken() { if (count(SHARD)) take(SHARD, 1); C.breakIt(); G.emit('save'); }
export function another() { if (!C.broke() || count(SHARD) || S.c.gold < ANOTHER) return false; pay(ANOTHER); C.mended(); give(SHARD); G.emit('save'); return true; }
/* you take her hammer. What comes of it is said by her, when it is over */
function strike(kind, onGlass) { glass = onGlass; last = kind; after(0.05, () => begin({ kind, glass: onGlass, done(how) {
  if (how === 'made' && !onGlass) make(kind); if (how === 'broke' && !onGlass) broken(); next = how === 'left' ? (onGlass ? 'choose' : 'sure') : onGlass ? (how === 'made' ? 'glassgood' : 'glassbad') : how === 'made' ? 'made' : 'broke';
  after(0.5, () => { const b = crew.find((c) => c.o.bench); if (b && G.zone === P.ID && !G.player.dead) startTalk('mark_breaker', b); else next = null; });
} })); return null; }
const may = () => C.tokens().length > 0, refused = () => !may() || S.c.level < LEVEL;
const row = (kind) => [ITEMS['adamant_' + kind].name.replace('Adamant ', '') + `: ${gold(PRICE[kind])}.`, () => { last = kind; if (S.c.gold < PRICE[kind]) return 'poor'; return count(SHARD) ? 'sure' : C.broke() ? 'another' : 'few'; }];
const back = ['Something else.', 'choose'], bye = ['That’s all.', null], ask = ['Make me something.', 'choose', () => !refused()], who = ['Who’s in the ring?', 'who', () => C.anyLeft()];
/* who stands there, and when, from the day itself (`stands`, mark-captains.js) */
const today = () => { C.hear(); const d = C.today(), c = C.stands(d), n = C.stands(d + 1), h = G.sky ? G.sky.hour : 12, Up = c.he[0].toUpperCase() + c.he.slice(1), now = C.won(c.id) === d ? `You’ve beaten ${c.name}, so that’s today done.` : C.lost() ? 'Nobody today. You’ve had your fight, and nobody fights twice in a day.' : h >= C.HOURS[1] ? `It was ${c.name} today, but ${c.he}’s gone in for the night.` : `It’s ${c.name} today, with ${c.arms}. ${c.tip}${h < C.HOURS[0] ? ` ${Up}’ll be there from nine.` : ''}`;
  const t = C.won(c.id) === d ? C.stands(d + 1) : n; const stays = c.first || C.beaten().length > 5; return now + (t.id === c.id ? `\n\nTomorrow it’s ${c.name} again.` + (C.lost() ? ` ${t.tip}` : '') + (stays ? ` ${Up}’ll be there every day until you’ve beaten ${c.he === 'she' ? 'her' : 'him'}.` : '') : `\n\nTomorrow it’s ${t.name}, with ${t.arms}.` + (C.lost() || C.won(c.id) === d ? ` ${t.tip}` : '')); };
/* THE GREEN METAL IS THE CAPTAINS' (his note, 29 Dec 2026: "the breaker still implies that you can just take the adamant willy-nilly"; Session 4092). Without a captain's token she makes nothing for anybody, is sorry for it, and says
   how one is had: whom you fight, where, when, and what it is good for (his A on #3630; Session 4103). Every line that must be acted on says who and what in its own words */
TALK.mark_breaker = { name: 'The breaker', title: 'At the bench', root: () => { const n = next; next = null; return n || (S.c.met.mark_breaker ? 'hub' : 'first'); }, nodes: {
  first: ['Mind your feet. Green ones cut through a boot.\n\nYou’re not from the mine, so I’ll say it once. When it knocks three times, move. Whoever’s knocking, they mean it kindly.', [['What is that out there?', 'blade'], ['What do you make here?', 'work'], ['I’ll mind my feet.', 'mind']]],
  /* her third answer was the only way out of the first list, and so the last one heard of the blade: it comes back to the other two (Session 4117; his note) */
  mind: ['Mind your feet.', [['What is that out there?', 'blade'], ['What do you make here?', 'work'], bye]],
  blade: ['Adamant. Nobody’s found the end of it. We dug down round it for iron, my grandmother’s lot did, and it just kept going.\n\nThe iron’s ours to dig. The adamant’s the captains’, all of it, down to the dust.', [['How do you break it?', 'how'], ['What do you make here?', 'work'], bye]],
  how: ['Fire does nothing to it, so you don’t forge it. You break it. There’s a weight hung over the big blade, on the second ledge. Show our man there a captain’s token, and he’ll let you drop it. One bit comes off and falls to the bottom.\n\nThen the whole roof starts knocking. That’s the part people don’t like.', [['How do I get a captain’s token?', 'ring', () => !may()], ['What do you make with it?', 'work'], bye]],
  work: [() => (!refused() ? 'You’ve got a captain’s token, so I may work for you. Blade, bow, a hat. One token, one bit of adamant, one thing. And you do the hitting.' : may() ? `You’ve got the token. But it cuts whoever’s holding it, if they’re not used to holding things. Come back at level ${LEVEL} and we’ll see.` : 'Whatever the captains ask for. Blades, helms. They weigh the adamant when they bring it to me, and they weigh it again when I’ve done. If there’s a crumb missing, I lose a hand. I’ve only got the two.\n\nSo I can’t make you anything. Not unless a captain says so, and there’s only one way they say it.'), [ask, ['What way is that?', 'ring', () => !may()], ['How do you break adamant?', 'how'], bye]],
  ring: ['You beat one of them. There are seven captains, and every day one of them stands in the ring of shields, up on the snow north of the city, from nine until four. Walk in, and you’ve said yes.\n\nWin, and you get that captain’s token. It’s good for one bit of adamant, and one thing made of it. Lose, and you go home and come back tomorrow.', [who, ['How do you break adamant?', 'how'], bye], () => { C.hear(); }],
  who: [today, [['What do I win?', 'ring', () => !may()], bye]],
  out: ['Back up in the cage, same as you came. Or there’s the hole at the very bottom. They broke through into a room down there, all square stone. None of us cut it. There’s a stair in it that goes up to the hillside.\n\nWe don’t use it. There was somebody in there. It took us one night to shut it, and nobody’s asked to go back and make it neater.', [ask, bye]],
  hub: [() => { const n = count(SHARD), t = C.tokens(); return n && !t.length ? 'That’s adamant you’ve got on you. I can hear it. They count that. Put it back where it fell, and I never saw you.' : n ? 'You’ve got your bit. I can hear it. What’s it to be?' : C.broke() ? `Yours broke, and I’m sorry about it. I’ve got another. ${gold(ANOTHER)}, and you can have another go.` : t.length ? `That’s ${t[0].name}’s token. Well, well. ${C.owed() ? 'Show it to our man at the weight, on the second ledge. He’ll let you drop it, once.' : 'Your bit’s at the bottom, by the big blade. Bring it here before somebody treads on it.'}` : 'Mind your feet.'; },
    [ask, ['Would you make something for me?', 'work', refused], [`Another shard, for ${gold(ANOTHER)}.`, () => (another() ? 'choose' : 'short'), () => C.broke() && !count(SHARD)], [...who.slice(0, 2), () => C.anyLeft() && (C.heard() || may() || C.beaten().length > 0)], ['What is that out there?', 'blade'], ['What’s the old stone on the sledge?', 'stone'], ['How do you break adamant?', 'how', () => !may()], ['Is there another way out?', 'out'], bye]],
  stone: [() => (awake() ? 'We call that one the Lodger. It was here before the mine was. There was always a bit of light in the writing, and you got used to that. Now the whole stone’s lit up, and it hums. I don’t sit with my back to it any more.' : 'We call that one the Lodger. It was here before the mine was, and it’s never paid. When the first tunnel fell in, they roped it to a sledge and ran it at the rock. The rock didn’t move. The Lodger didn’t get a scratch.'), [['What’s it for?', 'use'], bye]],
  use: ['Nobody knows. Ask anybody down here, and they’ll tell you nobody knows, and then they’ll tell you what they think.', [bye]],
  choose: ['What’s it to be?', [['Something with an edge.', 'edge'], ['Something heavy.', 'heavy'], ['A bow, a staff or a wand.', 'far'], ['Something to wear.', 'wear'], bye]],
  edge: ['Long, short, or stupid?', [row('sword'), row('dagger'), row('greatsword'), back]],
  heavy: ['That I can do with my eyes shut. I have done.', [row('axe'), row('mace'), row('greataxe'), row('maul'), row('shield'), back]],
  far: ['I only do the green bits. The rest’s pine and patience.', [row('bow'), row('staff'), row('wand'), back]],
  wear: ['Don’t scratch your nose in it.', [row('plate'), row('helm'), row('gauntlets'), row('greaves'), back]],
  /* what a bad blow costs, before the first of them */
  sure: [() => `${a(last)[0].toUpperCase() + a(last).slice(1)}. ${gold(PRICE[last])}, and you pay me when it’s done.\n\nYou strike it. It’s your token, so it’s your arm. Turn the shard until the crack’s under my chisel, and hit it when the light gets there. Five good ones, and it’s done.\n\nHit it badly and it breaks. Then another shard’s ${gold(ANOTHER)}. You won’t have to beat another captain.`, [['Give me the hammer.', () => strike(last, false)], ['Let me try it on glass first.', () => strike(last, true)], back, bye]],
  glassgood: ['There. That was glass, but it doesn’t know that. Do it like that.', [['Give me the hammer. The real one this time.', () => (count(SHARD) ? strike(last, false) : 'few')], ['Once more on glass.', () => strike(last, true)], bye]],
  glassbad: ['That’s what it does. Better the glass than the other. Look at the crack first, then the light.', [['Again, on glass.', () => strike(last, true)], ['I’m ready. Give me the real one.', () => (count(SHARD) ? strike(last, false) : 'few')], bye]],
  broke: [() => `Oh, that’s a shame. No, leave it, you’ll cut yourself.\n\nI’ve got another shard. ${gold(ANOTHER)}, and you can have another go. The token’s still good.`, [[`Here’s ${gold(ANOTHER)}.`, () => (another() ? 'sure' : 'short')], ['Not now.', null]]],
  another: [() => `You’ve no shard. Yours broke. I’ve got another, for ${gold(ANOTHER)}.`, [[`Here’s ${gold(ANOTHER)}.`, () => (another() ? 'sure' : 'short')], ['Not now.', null]]],
  short: [() => `That’s not ${gold(ANOTHER)}. I’ll keep the shard here. It isn’t going anywhere, and neither am I.`, [bye]],
  few: [() => (C.owed() ? 'You’ve no shard. Show your token to our man at the weight, on the second ledge. He’ll let you drop the weight on the big blade, and one bit breaks off. Bring it here.' : 'You’ve no shard. It’s still lying at the bottom, by the big blade. Go and get it, and listen for the knocks.'), [bye]],
  poor: [() => `The bit, yes. The money, no. That one’s ${gold(PRICE[last])}.`, [['Something cheaper, then.', 'choose'], bye]],
  made: [() => (many(last) ? 'There. Your ' + named(last) + '. You made those.' : `There. One ${named(last)}. You made that.`) + ` Don’t test ${many(last) ? 'them' : 'it'} on your thumb. Everybody tests it on their thumb.` + (C.anyLeft() ? '\n\nIf you want another, that’s another captain.' : ''), [who, ['Thank you.', null]]],
} };
/* what she makes is told by her, not on a page: the key goes to her list (Session 4090) */
trades('mark_breaker', { word: 'Trade', node: 'choose', why: () => (!may() ? 'only with a captain’s token' : S.c.level >= LEVEL ? '' : `at level ${LEVEL}`), open: () => { const b = crew.find((c) => c.o.bench); if (b) { startTalk('mark_breaker', b); Talk.go('choose'); } } });
export const askSpot = () => ({ id: 'mark:mine:breaker', trade: () => G.trade.of('mark_breaker'), x: P.BENCH.x - 0.3, z: P.BENCH.z - 1.2, y: 0, r: 1.8, label: 'Talk to the breaker', when: () => !Anvil.on, act: () => { const b = crew.find((c) => c.o.bench); if (b) startTalk('mark_breaker', b); } });

/* THE OLD STONE on the gallery's sledge (mark-stones-tunnel.js) has a name down here, and three of them have a line about it (his note, 29 Dec 2026: "There's also an Old Stone, but no one mentions that?"; Session 4092).
   They know that it was there before the mine, that no pick has marked it, and that it hummed once; not what it is for. What each says changes when it wakes (`awake`, mark-stones-plan.js). Drafts, as all of these are */
const LODGER = ['What’s the old stone on the sledge?', 'stone'];
/* one of the two at the iron face (Session 4092) */
TALK.mark_hewer = { name: 'A miner', title: 'At the iron', root: () => 'first', nodes: {
  first: ['Iron. That’s all we hit. Touch the green stuff, and you go up in the cage and you don’t come back down.', [LODGER, ['I’ll leave you to it.', null]]],
  stone: [() => (awake() ? 'The Lodger. My grandfather heard it hum once. Everybody laughed at him, all his life. Now it hums all day long, and we’ve all heard it. He’d have been unbearable.' : 'The Lodger. My grandfather heard it hum once, on his own down here, at the end of a shift. He went up in the cage and kept goats after that.'), [['I’ll leave you to it.', null]]],
} };
export const hewSpot = () => ({ id: 'mark:mine:hewer', x: -30.2, z: 14.9, y: 0, r: 1.5, label: 'Talk to the miner', act: () => { const b = crew.find((c) => c.o.id === 'hew0'); if (b) startTalk('mark_hewer', b); } });

/* the captains' man (Session 4053). Drafts: to a stranger, how the weight is earned; and to one with a token, that it is good for one drop */
TALK.mark_winch = { name: 'The captains’ man', title: 'At the winch', root: () => (C.owed() ? 'may' : C.tokens().length ? 'had' : 'no'), nodes: {
  no: ['No. The weight’s the captains’. So is the adamant, and every bit that comes off it. I count them.\n\nBeat one of the seven captains in the ring of shields and show me the token. Then you can drop the weight. Once.', [['Where is the ring of shields?', 'ring'], LODGER, ['All right.', null]]],
  ring: ['On the snow north of the city. Nine men with shields, standing in a circle. You can’t miss it. One of the captains is there every day, from nine until four. The breaker always knows which.', [['All right.', null]], () => { C.hear(); }],
  may: [() => { const c = C.owed(); return `That’s ${c.name}’s token. ${c.he === 'she' ? 'She' : 'He'}’ll never hear the end of this from me.\n\nGo on, then. Wind the weight up and let it go. One bit breaks off, and it falls to the bottom. Stand clear of the rope.`; }, [['I will.', null], LODGER]],
  had: ['One token, one drop. You’ve had yours. Your bit’s gone to the bottom, or it’s in your pocket. Either way I’ve written it down.', [LODGER, ['All right.', null]]],
  stone: [() => (awake() ? 'That’s the Lodger. It was here before the mine. All it ever did was glow a bit. Now it’s humming, and I’ve been told to watch that as well. Nobody’s told me what I do if it moves.' : 'That’s the Lodger. It was here before the mine. Every man who’s worked down here has had a go at it with a pick, and there’s not a mark on it. That one I don’t have to count.'), [['All right.', null]]],
} };
export const stopped = () => { const b = crew.find((c) => c.o.post); if (b) startTalk('mark_winch', b); };
export const guardSpot = () => ({ id: 'mark:mine:guard', x: P.GUARD.x + 0.5, z: P.GUARD.z - 0.8, y: P.SHELF, r: 1.5, label: 'Talk to the captains’ man', act: stopped });
