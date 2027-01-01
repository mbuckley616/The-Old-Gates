// What a save holds, and the rules that change it: what you carry and wear, what you have practised, what you chose.
// The character's part and the world's part are kept apart (S.c and S.w), so a friend could one day bring theirs to your world.
import { G, say } from './ctx.js';
import { handOf } from './moves.js';
import { PER_LEVEL, ORDER, blank, placed, attrK, gives, spendOf } from './attrs.js';
import { METAL_ITEMS } from './metals.js';   /* bronze, mithril, orichalcum, and what iron and steel wanted (Session 3950) */

export const ITEMS = {
  ...METAL_ITEMS,
  /* what a new game begins with is of the first metal, and worse than any bronze one finds. Its id is the old one, for the saves that hold it (Session 3950) */
  rusty_sword: { name: 'Old Bronze Sword', type: 'weapon', mesh: 'oldbronzesword', skill: 'blade', dmg: 13, value: 6, desc: 'A crypt blade, gone green and pitted to the fuller. It will cut, if you insist.' },
  iron_sword: { name: 'Iron Sword', type: 'weapon', mesh: 'ironsword', skill: 'blade', dmg: 17, value: 60, desc: 'Bram’s work. Plain, true, and heavier toward the point than it looks.' },
  steel_sword: { name: 'Steel Longsword', type: 'weapon', mesh: 'steelsword', skill: 'blade', dmg: 21, value: 180, desc: 'Ironhaven steel, drawn long. The reach is worth the weight.' },
  iron_dagger: { name: 'Iron Dagger', type: 'weapon', mesh: 'irondagger', hand: 'dagger', skill: 'blade', dmg: 17, value: 40, desc: 'A hand and a half of Bram’s iron, ground on both edges. It asks you to stand closer than you would like.' },
  wood_axe: { name: 'Woodcutter’s Axe', type: 'weapon', mesh: 'axe', hand: 'axe', skill: 'blunt', dmg: 16, post: 1.3, value: 30, desc: 'Made for oak. It does not much mind what else it meets.' },
  iron_mace: { name: 'Iron Mace', type: 'weapon', mesh: 'ironmace', hand: 'mace', skill: 'blunt', dmg: 15, post: 1.6, value: 60, desc: 'Four flanges on an ash haft. It does less than an edge to flesh and a good deal more to a raised shield.' },
  /* what Bram puts in your hand when he sends you to the five (his B on Bram's five and his "as picked", 10 Dec): weight,
     and the least of it. The mace on his shelf does two thirds more and shakes a raised guard harder. The 9 and the 1.3
     are first guesses */
  smith_hammer: { name: 'Smith’s Hammer', type: 'weapon', mesh: 'hammer', hand: 'mace', skill: 'blunt', dmg: 9, post: 1.3, value: 8, desc: 'A square iron head on a short ash haft, its face worn bright. It has moved hotter things than whatever you mean it for.' },
  iron_greatsword: { name: 'Iron Greatsword', type: 'weapon', mesh: 'irongreat', hand: 'great', skill: 'blade', dmg: 17, value: 110, desc: 'As long as its bearer is tall, and it wants both hands. Bram made it for a man who did not come back for it.' },
  iron_greataxe: { name: 'Iron Great Axe', type: 'weapon', mesh: 'irongreataxe', hand: 'greataxe', skill: 'blunt', dmg: 18, post: 1.3, value: 110, desc: 'A beard as long as your forearm, on a haft as long as you can swing. Stand clear. They will not.' },   /* (Session 4078) */
  iron_maul: { name: 'Iron Maul', type: 'weapon', mesh: 'ironmaul', hand: 'maul', skill: 'blunt', dmg: 15, post: 1.6, value: 110, desc: 'For driving posts. It is lifted once, and the rest it does by itself.' },
  /* the first thing that holds a charge (backlog 1.13, and "embers", below): warm, it does its 27 and the 6 over the
     Steel Longsword's 21 are the word's harm; cold, it is that longsword. The words are his (15 Dec 2026) */
  warden_brand: { name: 'The Warden’s Brand', type: 'weapon', rare: 3, mesh: 'longsword', skill: 'blade', dmg: 27, value: 600, glow: true, charge: { cold: 21, full: 60, row: 'The script', feed: 'Feed the Brand', spent: 'The Brand has gone cold.' }, desc: 'The script along the blade is the same hand as the script on the gate. It is warm, and should not be.' },
  old_staff: { name: 'Old Staff', type: 'weapon', mesh: 'staff', hand: 'staff', skill: 'arcana', word: 'solas', dmg: 15, value: 30, desc: 'Ash gone grey, as tall as you are. One plain mark is cut near its head, by a hand that was not yours.' },
  old_wand: { name: 'Old Wand', type: 'weapon', mesh: 'wand', hand: 'wand', skill: 'arcana', word: 'solas', dmg: 15, value: 30, desc: 'Ash gone grey, the length of your forearm. The staff’s plain mark is cut near its tip, by a hand that was not yours.' },
  /* what is laid on one who wakes with a bow (his "as picked" of 10 Dec): the hunting bow's stave gone dry, as the rusty
     sword is to Bram's iron, so that his bow is something to buy. The 12 and the 6 are first guesses */
  worn_bow: { name: 'Worn Bow', type: 'weapon', mesh: 'oldbow', hand: 'bow', skill: 'bow', dmg: 12, value: 6, desc: 'Ash, dry and grey, the wax long gone out of it. It bends, and grudges you every inch.' },
  hunting_bow: { name: 'Hunting Bow', type: 'weapon', mesh: 'huntbow', hand: 'bow', skill: 'bow', dmg: 15, value: 55, desc: 'Ash, waxed and plain. It was made for deer, and has no opinion on what else it is pointed at.' },
  arrow: { name: 'Arrow', type: 'ammo', value: 1, desc: 'An ash shaft, a goose feather, a leaf of iron. Most can be had back from where they land.' },
  arrows: { name: 'Sheaf of Arrows', type: 'misc', value: 9, opens: ['arrow', 10], desc: 'Ten, tied with twine.' },
  // the off hand holds a shield or a torch, never a second weapon (three-ways-to-fight.md; his #399: it stays in the hand).
  // A torch guards nothing: with one, the guard is whatever the main hand's own is
  torch: { name: 'Torch', type: 'torch', mesh: 'torch', value: 4, desc: 'A stave of ash, its head bound in rag and pitch. It burns for as long as you carry it.' },
  round_shield: { name: 'Limewood Shield', type: 'shield', block: 1, guard: 0.75, value: 45, desc: 'Board, hide and an iron boss. Behind it a blow is only a noise.' },
  // what is worn: `armor` is the share of a blow it stops at Armour 50. On you it is that times 0.75 to 1.25 by your
  // Armour (armourK, below; Michael's B on Session 3165's second question), so at a new character's 10 these three
  // stop the 5, 14 and 26 in a hundred they stopped before the skill counted
  travel_clothes: { name: 'Traveller’s Clothes', type: 'body', armor: 0.0625, value: 10, look: {}, desc: 'What you woke in. Whoever dressed you expected a long road.' },
  leather_jerkin: { name: 'Boiled Leather Jerkin', type: 'body', armor: 0.175, value: 90, look: { armour: 0x4a3524, pauldron: 0x3a2a1c, bracer: 0x2e2116, trim: 0x2e2116, pauldronK: 1.3, skirtK: 1.1 }, desc: 'Stiff as a board until it has been rained on twice.' },
  crown_mail: { name: 'Crown Mail', type: 'body', heavy: true, armor: 0.325, value: 320, look: { armour: 0x7d8288, sleeve: 0x6c7076, pauldron: 0x8d9299, bracer: 0x5d6168, trim: 0xb08c3a, metal: true }, desc: 'Riveted rings under a crimson surcoat band. The Crown does not lend these.' },
  // worn on the head, the hands and the legs (backlog 1.12; the names, the lines and where each is sold are his A of
  // 11 Dec 2026, "All seven as picked"). Each piece's `look` is laid over the body's (actors/rig.js: helm, gauntlet,
  // greaves). `heavy` is iron, and the mail: each heavy piece worn adds a tenth to what a roll costs, and the roll
  // itself is no shorter and no slower (his A of the same day). What each stops and is worth are first guesses
  leather_cap: { name: 'Boiled Leather Cap', type: 'head', armor: 0.03, value: 30, look: { helm: 'cap', helmC: 0x7a5a36, helmTrim: 0x2e2116 }, desc: 'Boiled, and shaped on a block that was not your head. It turns rain, branches and the flat of a blade.' },
  kettle_hat: { name: 'Kettle Hat', type: 'head', heavy: true, armor: 0.06, value: 110, look: { helm: 'kettle', helmC: 0x5d6168, helmTrim: 0x4a4e55 }, desc: 'An iron bowl with a brim, as a pot has. Bram says the brim is for whatever comes down.' },
  crown_helm: { name: 'Crown Helm', type: 'head', heavy: true, armor: 0.07, value: 160, look: { helm: 'nasal', helmC: 0x62676e, helmTrim: 0xb08a2e }, desc: 'An iron cone, a gilt band, a bar down the nose. The bar is the first thing you stop seeing.' },
  hide_gauntlets: { name: 'Hide Gauntlets', type: 'hands', armor: 0.02, value: 25, look: { gauntlet: 0x4e3b28, cuffK: 1.45 }, desc: 'Thick hide and a long cuff. A hedger’s, before they were anyone’s armour.' },
  iron_gauntlets: { name: 'Iron Gauntlets', type: 'hands', heavy: true, armor: 0.05, value: 95, look: { gauntlet: 0x42464c, cuffK: 1.3 }, desc: 'A cuff to the forearm and a plate for every finger. You will not thread a needle in them.' },
  leather_greaves: { name: 'Boiled Leather Greaves', type: 'legs', armor: 0.03, value: 35, look: { greaves: 0x3a2c1e }, desc: 'Shin and knee in boiled hide. The outlaws at the watchtower wear the same, and for the same reason.' },
  iron_greaves: { name: 'Iron Greaves', type: 'legs', heavy: true, armor: 0.06, value: 120, look: { greaves: 0x50545a, greavesTrim: 0x666b72 }, desc: 'A plate from instep to knee and a cop over it. You will hear yourself coming.' },
  /* cloaks (Session 3640; his answer on #3144, 26 Dec 2026): a slot of their own, put on and taken off like any piece.
     A cloak adds a little armour to whatever else is worn and replaces nothing; how each is cut, painted and hangs is
     its row of CLOAKS (actors/cloaks.js), named by `look.cloak`. Three hold a charge and do one small thing while warm (`charge`, `ward`; `wardOn`, below). The
     names and the lines are plain drafts, and what each stops and is worth are first guesses */
  blue_cloak: { name: 'Blue Wool Cloak', type: 'cloak', armor: 0.02, value: 18, look: { cloak: 'blue' }, desc: 'Folded small and left with the dead. Good wool, and nobody had worn it.' },
  sack_cape: { name: 'Sackcloth Cape', type: 'cloak', armor: 0.01, value: 6, look: { cloak: 'sack' }, desc: 'A grain sack, opened down one seam. It keeps the rain off your shoulders and nothing else.' },
  hide_cloak: { name: 'Oiled Hide Cloak', type: 'cloak', armor: 0.03, value: 60, look: { cloak: 'hide' }, desc: 'Hide rubbed with tallow until water runs off it. It stands up by itself when you take it off.' },
  striped_cloak: { name: 'Striped Wool Cloak', type: 'cloak', armor: 0.02, value: 45, look: { cloak: 'striped' }, desc: 'Ochre and brown in bands a hand wide. You can be seen across a market in it.' },
  check_cloak: { name: 'Drover’s Check Cloak', type: 'cloak', armor: 0.02, value: 55, look: { cloak: 'check' }, desc: 'The green check the road’s drovers wear. Cut round, so the hem stays out of the mud.' },
  fur_cloak: { name: 'Wolf-collar Cloak', type: 'cloak', armor: 0.04, value: 150, look: { cloak: 'fur' }, desc: 'Grey wool to the ankle and a wolf’s pelt across the shoulders. Heavy, and warm in any weather.' },
  sea_cloak: { name: 'Shipmaster’s Cloak', type: 'cloak', armor: 0.02, value: 260, look: { cloak: 'sea' }, desc: 'Blue and white, cut long, with a gold edge to it. Masters of Aurenne’s ships wear them ashore, and seldom sell one.' },   /* (had only of a trader at sea: Session 3910) */
  crimson_cloak: { name: 'Crimson Cloak', type: 'cloak', armor: 0.02, value: 190, look: { cloak: 'crimson' }, desc: 'Fine cloth, split up the back for riding, with a pale ring worked on it as broad as a shield.' },
  moth_cloak: { name: 'Moth-grey Cloak', type: 'cloak', rare: 2, armor: 0.01, value: 240, charge: { full: 60, row: 'Its warmth', feed: 'Feed the cloak', spent: 'The Moth-grey Cloak has gone cold.' }, ward: 'hush', look: { cloak: 'moth' }, desc: 'Fine grey cloth, its hem gone to threads. While it is warm, your steps are hard to hear.' },
  feather_cloak: { name: 'Featherfall Cape', type: 'cloak', rare: 2, armor: 0.01, value: 220, charge: { full: 12, row: 'Its warmth', feed: 'Feed the cape', spent: 'The Featherfall Cape has gone cold.' }, ward: 'fall', look: { cloak: 'feather' }, desc: 'A short pale cape with a woven band. While it is warm, a fall hurts you less.' },
  ember_cloak: { name: 'Ember-hemmed Cloak', type: 'cloak', rare: 2, armor: 0.02, value: 260, charge: { full: 20, row: 'Its warmth', feed: 'Feed the cloak', spent: 'The Ember-hemmed Cloak has gone cold.' }, ward: 'well', look: { cloak: 'ember' }, desc: 'Black wool with a red hem that is warm to the hand. While it is warm, a drink from the flask gives back some magicka.' },
  /* The treasures (Session 3859; Michael, 28 Dec 2026, of a chest at the end of a fine place: "it feels somewhat wasted on a single
     standard chest"): one thing each at the end of eight hard ways, in no other chest, shop or pocket (`TREASURE`, game/loot.js). `does`
     is what one does, in the pack's words; what does it is game/treasures.js, and how each looks actors/treasure-shapes.js. The
     five that burn or wake hold a charge and are fed by embers as the rest are. They are worth more than anything a shop has, and each is
     better at its one thing than it was, never at harm (Session 3909). Names and lines are drafts, numbers first guesses */
  captains_needle: { name: 'The Captain’s Needle', type: 'charm', rare: 3, trophy: true, treasure: true, value: 1000, does: 'at sea, lights run toward the nearest place whose treasure you have not found', charge: { full: 60, row: 'Its warmth', feed: 'Feed the needle', spent: 'The Captain’s Needle has gone cold.' }, desc: 'A brass case with no north marked in it. The needle has never cared where north was.' },
  rings_cloak: { name: 'Cloak of the Five Rings', type: 'cloak', rare: 3, trophy: true, treasure: true, armor: 0.02, value: 1200, does: 'a glide sinks half as fast and costs a third less magicka', charge: { full: 45, row: 'Its warmth', feed: 'Feed the cloak', spent: 'The Cloak of the Five Rings has gone cold.' }, ward: 'soar', look: { cloak: 'rings' }, desc: 'Storm-grey, and lighter than it should be. Hang it on a peg and it will not hang straight.' },
  keepers_lantern: { name: 'Lightkeeper’s Lantern', type: 'charm', rare: 3, trophy: true, treasure: true, value: 900, does: 'in the dark it lights your way from the belt, with both hands free', charge: { full: 75, row: 'Its warmth', feed: 'Feed the lantern', spent: 'The Lightkeeper’s Lantern burns low.' }, desc: 'Small, sooty and well made. Somebody carried it up those stairs every night, and then one night did not.' },
  swallow_bow: { name: 'Swallowtail Bow', type: 'weapon', mesh: 'swallowbow', hand: 'bow', skill: 'bow', rare: 3, trophy: true, treasure: true, dmg: 17, value: 1100, does: 'an arrow you loose comes back to your hand, and drawing it costs no stamina', charge: { full: 90, cold: 17, row: 'Its warmth', feed: 'Feed the bow', spent: 'The Swallowtail Bow has gone cold.' }, desc: 'Blue-black, pale in the belly, forked at both tips. What it sends out comes home.' },
  still_shield: { name: 'Stillwater Shield', type: 'shield', mesh: 'stillshield', block: 1, guard: 0.55, rare: 3, trophy: true, treasure: true, value: 1100, does: 'an arrow or a bolt of light you guard goes back to whoever sent it, and costs you no stamina', charge: { full: 60, row: 'Its warmth', feed: 'Feed the shield', spent: 'The Stillwater Shield has gone cold.' }, desc: 'Silver, and so smooth that it shows you the sky. Breathe on it and rings go out from the middle.' },
  dawn_circlet: { name: 'The Dawn Circlet', type: 'head', rare: 3, trophy: true, treasure: true, armor: 0, value: 3000, look: { circlet: 0xb98a38 }, desc: 'Gold leaves, so thin that they move when you breathe. It would not stop a thrown apple.' },
  crag_gloves: { name: 'Cragsman’s Gloves', type: 'hands', rare: 3, trophy: true, treasure: true, armor: 0.035, value: 850, grip: true, does: 'pulling yourself up onto a ledge is quicker and costs no stamina, and you can catch one however fast you fall', look: { gauntlet: 0x6b4a2c, gauntletHorn: 0xe2d3a8 }, desc: 'Goatskin, with a ram’s horn cut into claws and sewn across the knuckles. They have been somewhere high.' },
  otter_boots: { name: 'Otterskin Boots', type: 'legs', rare: 3, trophy: true, treasure: true, armor: 0.045, value: 850, swims: 1.5, does: 'you swim half as fast again, and swimming hard costs no stamina', look: { greaves: 0x33261d, bootFur: 0x3b2d23 }, desc: 'The fur is on the outside, oiled, and lies one way. They are never quite dry and your feet never quite wet.' },
  ash_charm: { name: 'Rowan Charm', type: 'charm', hp: 15, value: 40, desc: 'Edna ties these for children and for fools. She did not say which you were.' },
  wolf_charm: { name: 'Wolf-tooth Cord', type: 'charm', stam: 15, value: 40, desc: 'The Greywood’s own teeth. You tire a little later with them at your throat.' },
  /* ---- the better gear (Session 3591): what lies above the first of each kind, for every way to fight. Names and lines are
     plain drafts. A step is the sword's own (13, 17, 21), and a kind keeps its ratio to the sword at every step: the dagger,
     the greatsword, the mace and the axe theirs beside the iron one, and the staff and the wand alike (his B on #1111).
     `post`, what a blow does to a guard, is the kind's and does not grow. The shapes are in actors/gear.js. First guesses */
  iron_axe: { name: 'Iron Axe', type: 'weapon', mesh: 'ironaxe', hand: 'axe', skill: 'blunt', dmg: 18, post: 1.3, value: 65, desc: 'A long bearded edge on an ash haft. This one was never meant for oak.' },
  yew_bow: { name: 'Yew Bow', type: 'weapon', mesh: 'yewbow', hand: 'bow', skill: 'bow', dmg: 17, value: 78, desc: 'Pale on its back and red in its belly, as good yew is. It gives back what you put into it.' },
  /* a better staff or wand does no more harm than the old: "An implement changes a form, never a number" (his B on #1111).
     `casts` is the one way in which it casts otherwise (Session 3591; first guesses): `wide`, how broad a gathered cast bursts;
     `far`, how fast its light flies, and so how far; `cost`, what a cast costs; `gather`, how long a held one takes to fill */
  iron_staff: { name: 'Iron-shod Staff', type: 'weapon', mesh: 'ironstaff', hand: 'staff', skill: 'arcana', word: 'solas', dmg: 15, casts: { wide: 1.25 }, value: 75, desc: 'Sound ash with an iron foot, its marked head caged in four bars. The mark is the old staff’s, and no plainer.' },
  iron_wand: { name: 'Iron-bound Wand', type: 'weapon', mesh: 'ironwand', hand: 'wand', skill: 'arcana', word: 'solas', dmg: 15, casts: { far: 1.33 }, value: 75, desc: 'Sound ash, iron at both ends. The mark is the old wand’s, and no plainer.' },
  steel_dagger: { name: 'Steel Dagger', type: 'weapon', mesh: 'steeldagger', hand: 'dagger', skill: 'blade', dmg: 21, value: 140, desc: 'Narrow at the guard and broad past the middle. It goes in easily, and that is all it was made for.' },
  steel_axe: { name: 'Steel Axe', type: 'weapon', mesh: 'steelaxe', hand: 'axe', skill: 'blunt', dmg: 22, post: 1.3, value: 165, desc: 'A crescent of pale steel with a spike behind it, for whoever is standing there.' },
  cast_off: { name: 'Cast-off', type: 'weapon', rare: 3, mesh: 'castoff', hand: 'axe', skill: 'blunt', dmg: 22, post: 1.9, value: 900, desc: 'The only blade on eleven ships, and it was locked away. A blow from it breaks a guard almost at once, and it goes through any rope there is.' },   /* what the last ship in the fog holds (Session 3851; world/fogtie.js) */
  steel_mace: { name: 'Steel Mace', type: 'weapon', mesh: 'steelmace', hand: 'mace', skill: 'blunt', dmg: 19, post: 1.6, value: 170, desc: 'Seven flanges, each drawn to a point. A helm is no great help against it.' },
  steel_greatsword: { name: 'Steel Greatsword', type: 'weapon', mesh: 'steelgreat', hand: 'great', skill: 'blade', dmg: 21, value: 195, desc: 'The two lugs over the cross are there to keep another blade off your hands. It balances better than anything that long should.' },
  steel_greataxe: { name: 'Steel Great Axe', type: 'weapon', mesh: 'steelgreataxe', hand: 'greataxe', skill: 'blunt', dmg: 22, post: 1.3, value: 195, desc: 'An edge on either side, so that it need not be turned round to come back.' },
  steel_maul: { name: 'Steel Maul', type: 'weapon', mesh: 'steelmaul', hand: 'maul', skill: 'blunt', dmg: 19, post: 1.6, value: 195, desc: 'Nine points to each face, as a mason’s has. It was never meant for stone.' },
  war_bow: { name: 'War Bow', type: 'weapon', mesh: 'warbow', hand: 'bow', skill: 'bow', dmg: 19, value: 180, desc: 'Dark, thick, and bound in steel. You do not so much draw it as argue with it.' },
  steel_staff: { name: 'Steel-bound Staff', type: 'weapon', mesh: 'steelstaff', hand: 'staff', skill: 'arcana', word: 'solas', dmg: 15, casts: { cost: 0.8 }, value: 185, desc: 'Walnut, shod and hooped in steel. The marked head stands inside the hoops and touches neither.' },
  steel_wand: { name: 'Steel-bound Wand', type: 'weapon', mesh: 'steelwand', hand: 'wand', skill: 'arcana', word: 'solas', dmg: 15, casts: { gather: 0.66 }, value: 185, desc: 'Walnut, with a steel cup to keep the hand and a steel hoop round the mark.' },
  iron_shield: { name: 'Iron-rimmed Shield', type: 'shield', mesh: 'ironshield', block: 1, guard: 0.65, value: 78, desc: 'Boards held in a broad iron rim, with iron across them. Heavier than limewood, and it tires you less.' },
  steel_shield: { name: 'Steel Shield', type: 'shield', mesh: 'steelshield', block: 1, guard: 0.55, value: 175, desc: 'One tall sheet of steel, ridged down the middle so that nothing lands square.' },
  steel_gauntlets: { name: 'Steel Gauntlets', type: 'hands', heavy: true, armor: 0.06, value: 145, look: { gauntlet: 0x8d97a3, gauntletPlate: 0xb0bac6 }, desc: 'A bell to the forearm and three plates over the back of the hand. They close more quietly than the iron ones.' },
  steel_greaves: { name: 'Steel Greaves', type: 'legs', heavy: true, armor: 0.07, value: 165, look: { greaves: 0x8d97a3, greavesTrim: 0x949eaa, greavesPlate: 0xb0bac6 }, desc: 'A keel down the shin and a wing outside the knee, so that what hits them slides.' },
  /* and for one who will not wear iron: a little under the iron set on what it stops, and it costs a roll nothing */
  deerhide_hood: { name: 'Deerhide Hood', type: 'head', rare: 2, armor: 0.045, value: 90, look: { helm: 'hood', helmC: 0x3a4034, helmTrim: 0x7a5f3c }, desc: 'Two hides thick over the crown, soft at the neck. You can hear in it, which is more than can be said for a helm.' },
  studded_coat: { name: 'Studded Hide Coat', type: 'body', armor: 0.24, value: 190, look: { armour: 0x3a4034, sleeve: 0x4a4438, pauldron: 0x2c3129, bracer: 0x2a2219, leather: 0x4a3018, trim: 0x7a5f3c, coat: 0x7a5f3c }, desc: 'Deerhide to the knee, studded where a blade would go. It moves when you do.' },
  deerhide_gloves: { name: 'Deerhide Gloves', type: 'hands', rare: 2, armor: 0.035, value: 85, look: { gauntlet: 0x3a4034, gauntletFold: 0x7a5f3c }, desc: 'Close at the fingers, doubled over the back of the hand. A string or a buckle is no trouble in them.' },
  deerhide_boots: { name: 'Deerhide Boots', type: 'legs', rare: 2, armor: 0.045, value: 95, look: { greaves: 0x3a4034, bootFold: 0x7a5f3c }, desc: 'To the knee and turned down, with a strap at the ankle. They make very little of a wet morning.' },
  /* the two charms' third step: what a charm does already (health, or stamina), twice over */
  amber_charm: { name: 'Amber Charm', type: 'charm', hp: 30, value: 130, desc: 'A lump of amber the colour of strong tea, on a cord. There is a fly in it, taking its time.' },
  silver_charm: { name: 'Silver Bell Charm', type: 'charm', stam: 30, value: 130, desc: 'A small silver bell with nothing in it to ring. You find your breath sooner with it on.' },
  /* Not a thing one carries (his A on #3181, 26 Dec 2026; Session 3673): it lies on the ground, and `refills` that many
     empty drinks of the flask as it is touched (`refill`, below; game/drops.js). No shop, chest or `give` hands one over.
     `value` is what the ones an old save carried were turned into (game/save.js) */
  draught: { name: 'Healing Draught', type: 'potion', refills: 1, value: 18, desc: 'Moonwort in spirits. Mira says the taste is how you know it works.' },
  /* It is no longer drunk (Session 3458; his word of 23 Dec 2026, game/brew.js): it goes into the flask at a rest, for
     the two stamina effects, as the draught was made to pour back into it. `into` is the words its page says so with */
  /* the herb for stamina, in the Stamina Tonic's place (his word of 24 Dec 2026: "Yes, replace the stamina tonic with a herb"; Session 3495; world/herbs.js has where it grows). The name is a plain draft */
  yarrow: { name: 'Yarrow', type: 'herb', into: 'the flask, at a rest: the stamina effects (Modify potions)', value: 7, desc: 'Flat heads of yellow-white flower on a tall stem, from dry banks and the edges of fields. Chewed, it is bitter, and the legs forget they are tired.' },
  bread: { name: 'Barley Loaf', type: 'food', heal: 14, value: 3, desc: 'Yesterday’s, by the feel.' },
  apple: { name: 'Vale Apple', type: 'food', heal: 7, value: 1, desc: 'Sharp and small.' },
  /* the one new ingredient (Session 3458): for the flask's two magic effects. Its name and its line are plain drafts.
     Sold by Mira until a places session plants it */
  bluecap: { name: 'Bluecap', type: 'herb', into: 'the flask, at a rest: the magicka effects (Modify potions)', value: 7, desc: 'A small blue mushroom from damp stone where the light is poor. It makes the tongue tingle.' },
  /* the two that grow on the island that breathes and nowhere else (Session 3854; world/seaisle.js). Drafts, both. Nothing is made of them yet: they are sold */
  ebb_rose: { name: 'Ebb-rose', type: 'herb', value: 45, desc: 'A sea-pink as big as a fist, that shuts when the tide turns. It smells of rain on a hot road.' },
  saltlamp: { name: 'Saltlamp', type: 'herb', value: 70, desc: 'A clear bulb full of brine, on a red stalk. In the dark it gives a little light, and goes on giving it.' },
  moonwort: { name: 'Moonwort', type: 'herb', value: 4, desc: 'Grows where the grass is long and the ground stays wet. Mira will want it.' },
  venison: { name: 'Venison', type: 'food', heal: 22, value: 5, desc: 'A haunch, cut in the wood and wrapped in dock leaves.' },
  /* what the towns' stalls have on them (Session 3798; game/sellers.js). The foods mend as bread does; the rest is for carrying home. All
     their names and lines are drafts */
  orange: { name: 'Coast Orange', type: 'food', heal: 8, value: 1, desc: 'Thick-skinned, and it smells of the tree.' },
  turnips: { name: 'Turnips', type: 'food', heal: 5, value: 1, desc: 'Three, pulled this morning, with the earth still on.' },
  onions: { name: 'Onions', type: 'food', heal: 5, value: 2, desc: 'Six, on a string.' },   /* (Orla would like some: game/sitters.js; Session 3830) */
  fish: { name: 'Sea Bream', type: 'food', heal: 18, value: 4, desc: 'Silver, and stiff from the salt.' },
  pie: { name: 'Meat Pie', type: 'food', heal: 20, value: 5, desc: 'Mutton, mostly. The crust is good.' },
  wine: { name: 'Coast Wine', type: 'food', drink: true, heal: 10, value: 4, desc: 'Red, in a flask with straw round it.' },
  flowers: { name: 'Bunch of Flowers', type: 'misc', value: 2, desc: 'Red and yellow, tied with string.' },
  spice: { name: 'Bag of Spice', type: 'misc', value: 12, desc: 'Red as rust. It came a long way by ship.' },
  lamp_oil: { name: 'Lamp Oil', type: 'misc', value: 3, desc: 'Clear yellow oil in a stopped jug.' },
  candles: { name: 'Candles', type: 'misc', value: 2, desc: 'Half a dozen, tallow, tied at the middle.' },
  rope: { name: 'Hank of Rope', type: 'misc', value: 6, desc: 'Ten paces of good hemp.' },
  cloth: { name: 'Length of Cloth', type: 'misc', value: 10, desc: 'Blue wool, enough for a coat.' },
  basket: { name: 'Basket', type: 'misc', value: 3, desc: 'Willow, with a handle that will take a load.' },
  clay_pot: { name: 'Clay Pot', type: 'misc', value: 2, desc: 'Red clay with a blue band round it.' },
  clock: { name: 'Small Clock', type: 'misc', value: 90, desc: 'Brass and walnut. It keeps good time.' },
  caged_bird: { name: 'Caged Bird', type: 'misc', value: 15, desc: 'A yellow finch. It sings when it is light.' },
  /* what the traders at sea carry of their own country's, and no shop ashore has (Session 3910; game/seatrader.js). Drafts, all of them */
  sea_salt: { name: 'Pan Salt', type: 'misc', value: 8, desc: 'A cone of it, grey-white, from the salt pans of Aurenne. It keeps meat, and settles quarrels about meat.' },
  blue_glass: { name: 'Aurennais Glass', type: 'misc', value: 42, desc: 'A small footed cup, blue as deep water. Hold it up and the light comes through it in rings.' },
  indigo: { name: 'Cake of Indigo', type: 'misc', value: 26, desc: 'Pressed hard and stamped with a maker’s mark. It will do forty coats, and your hands.' },
  glazed_tile: { name: 'Glazed Tile', type: 'misc', value: 14, desc: 'White, with a blue star. One of a wall of them, somewhere.' },
  /* what Orla ladles out, one bowl a day (Session 3944; world/orla.js). `warm`: for so many seconds after it the sea takes less of you (actors/player.js, game/diving.js) */
  orla_soup: { name: 'Orla’s Soup', type: 'food', heal: 45, warm: 240, rare: 1, value: 4, desc: 'Kale, limpets, and something that was once a carrot. It has been on the fire for thirty years, and it is still hot.' },
  honey: { name: 'Crock of Honey', type: 'food', heal: 24, value: 9, desc: 'Heather honey from the Gatelands’ hives, dark, with wax on the top of it.' },
  fleece: { name: 'Fleece', type: 'misc', value: 12, desc: 'A whole one, washed and rolled. It is heavier than it looks.' },
  raw_amber: { name: 'Raw Amber', type: 'misc', value: 38, desc: 'As the sea left it on a beach of the Mark: a dull crust, and a fire inside.' },
  deer_hide: { name: 'Deer Hide', type: 'misc', value: 12, desc: 'Soft, and worth more than a wolf’s to anyone who makes gloves.' },
  /* what a lock is opened with (ui/lock.js), one spent each time one snaps. Its name is his (16 Dec 2026); it has no line until he writes one */
  lockpick: { name: 'Lockpick', type: 'misc', value: 6 },
  ember: { name: 'Ember', type: 'misc', value: 6, feeds: 1 / 3, desc: 'What one of them leaves when it comes apart. Warm, as a stone taken from the hearth is warm.' },
  wolf_pelt: { name: 'Wolf Pelt', type: 'misc', value: 9, desc: 'Grey, thick, and still smelling of the wood.' },
  /* what a goat leaves (actors/goat.js; Session 3452): plain drafts, names, lines and numbers, a little under a deer's */
  goat_meat: { name: 'Goat Meat', type: 'food', heal: 18, value: 4, desc: 'Lean and dark. Better stewed than roasted.' },
  goat_hide: { name: 'Goat Hide', type: 'misc', value: 9, desc: 'Long-haired and tough. It keeps the rain off.' },
  /* what a boar leaves (backlog 1.11; the two names, their lines, the 26, the 6 and the 15 are his A of 14 Dec 2026,
     "Meat every time, a tusk one time in two"; no hide) */
  boar_meat: { name: 'Boar Meat', type: 'food', heal: 26, value: 6, desc: 'Dark, and more fat on it than a deer carries. It wants a long fire.' },
  boar_tusk: { name: 'Boar Tusk', type: 'misc', value: 15, desc: 'Yellow, curved, and as long as your hand. It kept its own edge.' },
  /* What each unique creature leaves, every time (Michael, 23 Dec 2026: "Ideally each unique creature has a specific drop
     that it offers 100% of the time as well, that has value but also may have a purpose, for alchemy, crafting, etc.";
     Session 3433). `TROPHY` in game/loot.js says whose each is. `use` is what it will be for, and the one word what it
     would bring to it (a reagent's property, a material's kind): read by nothing yet, for backlog 2.6 and 1.13 to
     take up. `trophy` keeps one lying where it fell for good. Names, lines, worths and uses are drafts, all of them */
  keeper_coal: { name: 'The Keeper’s Coal', type: 'misc', value: 300, rare: 3, trophy: true, use: { crafting: 'charge', alchemy: 'fire' }, desc: 'It burned behind the keeper’s ribs, and it has not gone out. An ember is a spark beside it.' },
  troll_shard: { name: 'Troll’s Back-shard', type: 'misc', value: 320, rare: 3, trophy: true, use: { crafting: 'whetstone', alchemy: 'mending' }, desc: 'A blade of grey stone that grew down its back, with the moss still on it. The moss is still growing.' },
  warm_cinder: { name: 'Unquenched Cinder', type: 'misc', value: 330, rare: 3, trophy: true, use: { alchemy: 'heat', crafting: 'fire' }, desc: 'Black stone from between its ribs. It is warm in the hand, and stays so in the rain.' },
  unmelting_ice: { name: 'Unmelting Ice', type: 'misc', value: 330, rare: 3, trophy: true, use: { alchemy: 'cold', crafting: 'ice' }, desc: 'Clear to the middle, where there is a small light. It is wet in the hand, and gets no smaller.' },   /* the creature of ice (Session 3592): a plain draft */
  faolchu_mark: { name: 'The Faolchú’s Mark', type: 'misc', value: 360, rare: 3, trophy: true, use: { crafting: 'binding', alchemy: 'misfire' }, desc: 'A disc of blackened bone, strung on a sinew cord. There’s a carving on the face — the strokes look like writing, but the order is wrong, as if the hand that made it didn’t know what shape it was making.' },   /* the Faolchú (Session 3681): its name and its line are the author's, docs/quest_writing.md */
  light_seed: { name: 'Seed of Clear Light', type: 'misc', value: 310, rare: 3, trophy: true, use: { crafting: 'light', alchemy: 'clarity' }, desc: 'What hung in the cage of ribs. It weighs nothing, and nothing near it throws a shadow.' },
  sail_rib: { name: 'Sail-rib of the Leviathan', type: 'misc', value: 340, rare: 3, trophy: true, use: { crafting: 'sail', alchemy: 'wind' }, desc: 'A spine of pale bone with a hand’s breadth of web left on it. The web stirs indoors.' },   /* the Sky Leviathan’s (Session 3671): a draft name and line */
  hanging_stone: { name: 'Hanging Stone', type: 'misc', value: 310, rare: 3, trophy: true, use: { crafting: 'stone', alchemy: 'lightness' }, desc: 'A chip of dressed stone from a great arch. Let go of, it stays where it was let go.' },
  stone_heart: { name: 'Stone Heart', type: 'misc', value: 300, rare: 3, trophy: true, use: { crafting: 'stone', alchemy: 'weight' }, desc: 'A fist of grey stone with a pale seam through it. Held to the ear, it is not quite still.' },
  bear_pelt: { name: 'Bear Pelt', type: 'misc', value: 130, rare: 2, trophy: true, use: { crafting: 'fur' }, desc: 'Black, heavy, and wide enough to sleep under. The claws came away with it.' },
  white_pelt: { name: 'White Bear Pelt', type: 'misc', value: 260, rare: 3, trophy: true, use: { crafting: 'warmth' }, desc: 'The hairs are clear as glass, and the skin under them is black. Snow will not lie on it.' },
  rimed_horn: { name: 'Snow Troll’s Horn', type: 'misc', value: 420, rare: 3, trophy: true, use: { crafting: 'horn', alchemy: 'cold' }, desc: 'It curls back and round like a ram’s. The frost on it has not melted by any fire yet.' },
  ring_boss: { name: 'Captain’s Shield Boss', type: 'misc', value: 340, rare: 3, trophy: true, use: { crafting: 'iron' }, desc: 'The iron from the middle of a round shield, dented by everyone who ever stood in the ring.' },
  chief_horn: { name: 'Outlaw Chief’s Horn', type: 'misc', value: 300, rare: 3, trophy: true, use: { crafting: 'horn' }, desc: 'A cow’s horn bound in black iron, on a strap gone dark with sweat. Blown, it is heard a long way off.' },
  duelist_clasp: { name: 'Duelist’s Clasp', type: 'misc', value: 130, rare: 2, trophy: true, use: { crafting: 'silver' }, desc: 'Silver, off the red cloak: a small blade laid across a ring. It is worn smooth where a thumb has rubbed it.' },
  mimic_tooth: { name: 'Mimic’s Tooth', type: 'misc', value: 130, rare: 2, trophy: true, use: { crafting: 'bone', alchemy: 'hunger' }, desc: 'Pale, hooked, and longer than a wolf’s. It grew out of oak.' },
  /* the giant spider's (Session 3449): a plain draft name and line */
  venom_sac: { name: 'Spider Venom Sac', type: 'misc', value: 45, rare: 2, trophy: true, use: { alchemy: 'venom' }, desc: 'The size of a fist, grey, and heavier than it should be. Cut out whole from behind the fangs. It is still warm.' },
  stalker_quills: { name: 'Stalker Quills', type: 'misc', value: 130, rare: 2, trophy: true, use: { crafting: 'needle', alchemy: 'sting' }, desc: 'Banded dark and pale, as long as your forearm, and hollow. They stood up when it meant to leap.' },
  strongbox: { name: 'Corwin’s Strongbox', type: 'quest', value: 0, desc: 'Locked, heavy, and not yours. It does not rattle like coin.' },
  rubbing: { name: 'Charcoal Rubbing', type: 'quest', value: 0, desc: 'Edna’s, thirty years old: a ring of marks that are not letters and are certainly writing.' },
  edna_account: { name: 'Edna’s Account', type: 'quest', value: 0, desc: 'Four close-written pages and the rubbing folded inside, for a man named Thurstan in Ironhaven.' },
  crypt_key: { name: 'Iron Key', type: 'quest', rare: 0, value: 0, desc: 'Cold, black, and longer than your hand. Laid among the gifts, for whoever would need it.' },   /* the grille's, in the crypt (world/cryptways.js; Session 3785): used up by it. A draft */
  orla_oil: { name: 'Lamp Oil', type: 'quest', rare: 0, value: 0, desc: 'A full flask. Somebody has written ORLA on it, and under that, NOT THE GOOD OIL.' },   /* for Orla, by Bartle (game/sitters.js; Session 3830) */
  orla_letter: { name: 'Letter for Orla', type: 'quest', rare: 0, value: 0, desc: 'Tied with kitchen string. The writing has gone through the paper in two places.' },   /* from her daughter, by Hodge (game/sitters.js; Session 3830) */
  wool_blanket: { name: 'Wool Blanket', type: 'quest', rare: 0, value: 0, desc: 'Grey, and heavier than it looks. It has been aired.' },   /* the same */
  half_tag_nine: { name: 'Half a Tag (9)', type: 'quest', rare: 0, value: 0, desc: 'Torn across. NINE. There is flour in the crease.' },   /* the miller's child's, for Sorcha (game/tagnine.js; Session 3962) */
  half_tag: { name: 'Half a Tag', type: 'quest', rare: 0, value: 0, desc: 'Torn across. It says when you will be back.' },   /* your own (world/sorcha.js) */
  whole_tag: { name: 'Your Tag', type: 'quest', rare: 0, value: 0, desc: 'Both halves, tied up with string.' },   /* the same, once it has been fetched. A draft */
  redmouth_rope: { name: 'Coil of New Rope', type: 'quest', value: 0, desc: 'A great coil of new hemp, whipped and tarred at its ends, as heavy as a child. Enough for one job.' },   /* from the wreck's hold, for Redmouth's lift or its big boat (world/redmouth.js; Session 3486). A plain draft */
  book_stones: { name: 'A Shepherd’s Reckoning', type: 'book', value: 12, desc: 'A thin herd-book with notes in the margins.', text: 'Counted at the spring wash: fourscore and three. Counted at the fall: fourscore and one, and the two were not taken by wolf, for a wolf leaves something.\n\nMy father’s father said the door in the north wall was shut when the first forge was lit here, and that it is not a door men made. I have grazed under it forty years. The sheep will not lie down within a stone’s throw of it. Sheep are not clever. I have decided to be no cleverer than my sheep.' },
  book_oswin: { name: 'Oratory Day-book, vol. XI', type: 'book', value: 0, desc: 'Brother Oswin’s record, in a small formal hand.', text: 'Eleventh year of the record. The marks inside the north door have not changed in my lifetime nor, by the old book, in the two lifetimes before. This spring they changed.\n\nI do not say they were broken. A broken thing is plain. These were altered — a stroke lengthened here, a ring closed there — as a clerk amends a deed. Someone is not straining at what binds that place. Someone is editing it.\n\nI have told Edna. Edna said, “I know,” which is the most frightening thing she has ever said to me.' },
};
for (const k in ITEMS) ITEMS[k].id = k;

// The skills book (Session 3165), as far as the vale needs it. A skill is raised by use. Five of them are a
// character's majors and five its minors (S.c.majors, S.c.minors), and a rise in any of those is a mark toward the level.
// Arcana is not of the book: it stays until the schools of magic take its place (backlog 2.4).
export const SKILLS = {
  blade: { name: 'Blade', desc: 'Raised by landing blows with a sword. Each level adds to the harm a sword does in your hand.', perks: [[25, 'Follow-through', 'The third blow of a chain strikes a quarter harder.'], [50, 'Breaker', 'Heavy blows shake a foe’s footing half again as much.'], [75, 'The Opening', 'A blow into a staggered foe strikes half again as hard.'], [100, 'Unbroken', 'Light blows cost a third less breath.']] },
  blunt: { name: 'Blunt', desc: 'Raised by landing blows with an axe, a mace or a maul. Each level adds to the harm it does in your hand.', perks: [] },
  bow: { name: 'Bow', desc: 'Raised by arrows that find their mark.', perks: [] },
  guard: { name: 'Guard', desc: 'Raised by blocking and by turning blows aside.', perks: [[25, 'Braced', 'Blocking costs a quarter less stamina.'], [50, 'Quick Wrists', 'The moment in which a blow can be turned is longer.'], [75, 'Answer', 'After turning a blow, your next strike lands half again as hard.'], [100, 'The Wall', 'Nothing gets past a raised guard.']] },
  hand: { name: 'Hand-to-hand', desc: 'Raised by landing blows with an empty hand. Each level adds to the harm a fist does.', perks: [] },
  athletics: { name: 'Athletics', desc: 'Raised by running hard, and by long roads.', perks: [[25, 'Deep Lungs', 'Fifteen more stamina.'], [50, 'Long Stride', 'You run a little faster.'], [75, 'Recover', 'Stamina returns a fifth faster.'], [100, 'Tireless', 'Thirty more stamina.']] },
  acrobatics: { name: 'Acrobatics', desc: 'Raised by jumping, and by rolling through blows that would have landed.', perks: [[25, 'Light Feet', 'Rolling costs a quarter less stamina.'], [50, 'Slip', 'You are untouchable a little longer in a roll.'], [75, 'Second Wind', 'Slipping a blow gives back a little stamina.'], [100, 'Smoke', 'Rolling costs half.']] },
  /* his A of 16 Dec 2026 (card `sneak-skill`), the name and the line his to the letter, and no perks yet (Session 3605).
     What it does is `HIDE`, below; what raises it is `CREEP` (actors/foes.js) and a blow from hiding (game/quests.js) */
  sneak: { name: 'Sneak', desc: 'Raised by moving unseen close to those who would know you, and by a blow from hiding. Each level shortens how far you are seen crouched.', perks: [] },
  armour: { name: 'Armour', desc: 'Raised by blows taken in what you wear. Each level adds to what it stops on you.', perks: [] },
  arcana: { name: 'Arcana', desc: 'Raised by speaking the old words and having them answer. What a great gate gave you grows with it.', perks: [[25, 'Thrift', 'The old words cost a fifth less.'], [50, 'Clear Voice', 'They answer a quarter more strongly.'], [75, 'Deep Well', 'Twenty more magicka.'], [100, 'Fluent', 'Magicka returns twice as fast.']] },
  /* the eleventh (Session 3461; his word of 24 Dec 2026: "alchemy level thresholds should allow you to combine more and
     more effects ... 50, add a second effect; 75, a third, 100, 4 effects"; game/brew.js). The perks' names are drafts */
  alchemy: { name: 'Alchemy', desc: 'Raised by brewing effects into your flask, by drinking them, and a little by picking herbs. Brewed at most rests and drunk in most fights, it rises about as fast as a weapon’s skill. Each level adds a little to what a drink heals.', perks: [[50, 'Second Measure', 'Your flask takes a second effect.'], [75, 'Third Measure', 'Your flask takes a third effect.'], [100, 'Fourth Measure', 'Your flask takes a fourth effect.']] },
  speech: { name: 'Speech', desc: 'Raised by trading, and by talking people round.', perks: [[25, 'Fair Dealing', 'Prices are a tenth kinder.'], [50, 'Plain Talk', 'People believe you more readily.'], [75, 'Known Face', 'Prices are a fifth kinder.'], [100, 'Silver', 'Merchants pay what a thing is worth.']] },
};
for (const k in SKILLS) SKILLS[k].id = k;
/* How far a crouched body is seen, by Sneak: as far as it always was at a minor's beginning (10), and `best` of that at
   100, in a straight line between. On top of the light, the cover and the kind (SNEAK, actors/foes.js), and for nobody
   who stands. A first guess */
export const HIDE = { from: 10, best: 0.5 };
export const hideK = (lv) => 1 - (1 - HIDE.best) * Math.min(1, Math.max(0, (lv - HIDE.from) / (100 - HIDE.from)));
export const need = (lv) => 4 + lv * 0.8;
// a level costs ten marks, and half the level more (Michael's B on #342); the first five cost 5, 6, 7, 8 and 9 (his answer on
// #2059). A mark is one rise in a major or a minor, and a quest finished pays some (mark(), below; what it pays: quests.js)
export const levelCost = (lv) => (lv < 6 ? 4 + lv : 10 + Math.floor(lv / 2));
// harm is the weapon's, times 0.6 to 1.4 by the skill that swings it: a weapon's number is what it does at skill 50
// what a staff casts is the word cut in it (three-ways-to-fight.md). Which word the old staff bears is the author's to
// name: Solas, light, is the design page's stand-in, and nothing in the canon says it yet
export const CARVED = { solas: { name: 'Solas', gloss: 'light', color: [2.7, 2.3, 1.3] } };
export const harmK = (lv) => 0.6 + 0.8 * Math.min(Math.max(lv, 0), 100) / 100;
// and what is worn stops its rating times this: three-quarters at Armour 0, a quarter over at 100
export const armourK = (lv) => 0.75 + 0.5 * Math.min(Math.max(lv, 0), 100) / 100;
export const FIST = 6;
/* The character you make (backlog 1.1). What is laid on you is yours to choose (Michael's A of 8 Dec 2026): a sword, a
   worn bow and a quiver of twenty, or an old staff; `skill` is the skill that thing is used by. Five skills are a character's
   majors and the rest of the ten its minors. A major begins at 15 and a minor at 10, as the slice's did, and a major is
   learned a quarter faster than a minor (LEARN, below). With no choice made a character is the slice's: the sword, and
   MAJORS */
export const LAID = {
  sword: { name: 'A sword', inv: [['rusty_sword', 1]], weapon: 'rusty_sword', skill: 'blade' },
  bow: { name: 'A bow and twenty arrows', inv: [['worn_bow', 1], ['arrow', 20]], weapon: 'worn_bow', skill: 'bow' },
  staff: { name: 'An old staff', inv: [['old_staff', 1]], weapon: 'old_staff', skill: 'arcana' },
  /* a fourth (his A of 15 Dec 2026, "A fourth thing laid on you"): the Old Wand, which no ordinary game held before.
     The row's name is his */
  wand: { name: 'A wand', inv: [['old_wand', 1]], weapon: 'old_wand', skill: 'arcana' },
};
const MAJORS = ['blade', 'guard', 'athletics', 'acrobatics', 'speech'];
export const START = { major: 15, minor: 10 };
/* what parts a major from a minor after the first day (his "as picked" of 10 Dec on the sheet's first call, the card's C):
   a major is learned a quarter faster, and it is made by slowing the minors, so a major is learned as fast as every skill
   was before. Practice in a minor counts four fifths */
export const LEARN = { minor: 0.8 };
// the five majors the sheet opens with: the slice's, with the skill of what is laid on you in Blade's place
export const majorsFor = (laid) => MAJORS.map((k) => (k === 'blade' && LAID[laid] ? LAID[laid].skill : k));

/* What a body looks like under what it wears (his A of 16 Dec 2026: chosen on the glass, live on your own body;
   game/opening.js; Session 3282). A row is [the key it is saved under in S.c.look, the word shown for it, its choices];
   a choice is [its id, the word shown for it (a colour has none: it is shown as itself), what it lays on the body's
   spec (actors/rig.js)]. The ids are what is saved: add to a row, and never rename in one. PLAIN is what every
   character had before there was a choice, so a save from then looks as it did. The words are labels, and first guesses */
export const LOOKS = [
  ['sex', 'You are', [['man', 'A man', {}], ['woman', 'A woman', { woman: true }]]],   /* (these two before the rest, and what a people is built like is worked out from them: `bodyOf`; Session 4102) */
  ['people', 'From', [['gate', 'The Gatelands', {}], ['mark', 'The Mark', {}], ['coast', 'Aurenne', {}]]],
  ['skin', 'Skin', [['pale', '', { skin: 0xe0b796 }], ['fair', '', { skin: 0xc79a76 }], ['tan', '', { skin: 0xb07f5a }], ['olive', '', { skin: 0x966845 }], ['brown', '', { skin: 0x71472e }], ['dark', '', { skin: 0x4c3021 }]]],
  ['hair', 'Hair', [['short', 'Short', { hairStyle: 'short' }], ['long', 'Long', { hairStyle: 'long' }], ['tail', 'Tied back', { hairStyle: 'tail' }], ['bun', 'Knotted up', { hairStyle: 'bun' }], ['bald', 'Shaved', { hairStyle: 'bald' }]]],
  ['tint', 'Hair colour', [['black', '', { hair: 0x15110f }], ['dark', '', { hair: 0x2a1c14 }], ['brown', '', { hair: 0x4d311d }], ['auburn', '', { hair: 0x6e351b }], ['red', '', { hair: 0x8f4420 }], ['straw', '', { hair: 0x8f7848 }], ['ash', '', { hair: 0xa08c66 }], ['grey', '', { hair: 0x858380 }], ['white', '', { hair: 0xd4d0c8 }]]],
  ['beard', 'Beard', [['none', 'None', {}], ['short', 'Short', { beard: 1 }], ['full', 'Full', { beard: 1, beardFull: true }]]],
  ['voice', 'Voice', [['man', 'A man’s', {}], ['woman', 'A woman’s', {}]]],   /* whose cries are yours (core/voicelist.js; Session 3935) */
  ['build', 'Build', [['slight', 'Slight', { bulk: 0.9, shoulders: 0.94 }], ['middling', 'Middling', {}], ['broad', 'Broad', { bulk: 1.12, shoulders: 1.07 }]]],
];
export const PLAIN = { sex: 'man', people: 'gate', skin: 'fair', hair: 'short', tint: 'dark', beard: 'none', voice: 'man', build: 'middling' };
// a look with every row answered: what was asked for where that is one of the row's ids, and the plain one where it is not
export const lookOf = (look) => Object.fromEntries(LOOKS.map(([k, , list]) => [k, look && list.some((q) => q[0] === look[k]) ? look[k] : PLAIN[k]]));
/* what a look lays on a body's spec, under what is worn (recalc, below). A beard is the hair's colour */
export function bodyOf(look) {
  const L = lookOf(look), o = Object.assign({}, ...LOOKS.map(([k, , list]) => list.find((q) => q[0] === L[k])[2]));
  if (o.beard) o.beard = o.hair;
  o.lids = 0.07;   /* (the eyes a hair less wide at rest) */
  const P = PEOPLES[L.people].body[L.sex]; for (const k in P) o[k] = k === 'bulk' || k === 'shoulders' ? (o[k] || 1) * P[k] : k === 'mass' ? P[k][L.build] : P[k];
  return o;
}
/* WHOSE PEOPLE ARE YOURS (Session 4102; Michael, 29 Dec 2026: man or woman, and one of three peoples, "with a small bonus for each people"; the three are docs/lore_canon.md, section 2).
     name, say, gift   what the page says of it: what one of them is called, a sentence, and what it gives, in words
     body              what being one lays on the body's spec, for a man and for a woman, over the rows of LOOKS: `bulk` and `shoulders` are of the build that was chosen, `mass` is
                       one for each build, `tall` is the height (the body's scale, Player.rebuild). A man of the Gatelands is empty: he is what everybody was. A Markman's numbers are
                       the Mark's own people's (world/markmen.js), a little nearer the middle, so that whatever is worn sits on them
     skins             those usual there, which the page shows first; every other is offered after them
     usual             the looks one of them begins with on the glass: any of them may be changed
     cold, trade, mp   the three gifts: how much slower the cold comes, how much better a price is, how much faster magicka comes back. None of them is asked of a blow */
export const PEOPLES = {
  gate: { name: ['Gatelander', 'Gatelander'], say: 'Farmers and herders who live beside the old gates.', gift: 'Your magicka comes back a little faster.', mp: 0.1, skins: ['pale', 'fair', 'tan'],
    body: { man: {}, woman: { tall: 0.965 } }, usual: { man: {}, woman: { hair: 'long', tint: 'auburn', build: 'slight' } } },
  mark: { name: ['Markman', 'Markwoman'], say: 'Tall, broad people from the cold north, who row and cut timber.', gift: 'The cold takes longer to reach you.', cold: 0.2, skins: ['pale', 'fair'],
    body: { man: { tall: 1.06, bulk: 1.1, shoulders: 1.08, limb: 1.02, brawn: 0.75, neck: 1.18, headScale: 1.235, span: 1.09, mass: { slight: 0.16, middling: 0.34, broad: 0.56 }, eyes: 0x6f7f88, face: 1 },
      woman: { tall: 1.03, bulk: 1.15, shoulders: 1.12, brawn: 0.55, neck: 1.12, headScale: 1.21, span: 1.05, mass: { slight: 0.24, middling: 0.44, broad: 0.62 }, eyes: 0x5d7690, face: 0 } },
    usual: { man: { skin: 'pale', hair: 'tail', tint: 'ash', beard: 'full' }, woman: { skin: 'pale', hair: 'long', tint: 'ash' } } },
  coast: { name: ['Aurennais', 'Aurennais'], say: 'Traders and sailors from the warm south, quick on their feet and with words.', gift: 'Shops charge a little less and pay a little more.', trade: 0.05, skins: ['tan', 'olive', 'brown'],
    body: { man: { bulk: 0.95, shoulders: 0.98, limb: 0.96, eyes: 0x2e1e14, face: 2 }, woman: { tall: 0.965, bulk: 0.96, eyes: 0x2e1e14, face: 2 } },
    usual: { man: { skin: 'olive', tint: 'black', beard: 'short' }, woman: { skin: 'olive', hair: 'long', tint: 'black', build: 'slight' } } },
};
/* the look one of a people begins with: every row of it */
export const usualOf = (people, sex) => ({ ...PLAIN, voice: sex, ...PEOPLES[people].usual[sex], people, sex });
/* what your people gives you of one of the gifts, or 0 */
export const gift = (k) => PEOPLES[lookOf(S.c && S.c.look).people][k] || 0;
/* how fast the cold of the land comes on you, against anybody else. Whatever else slows it is taken off here with it, and all of it together is never more than a third */
export const coldPace = (...less) => Math.max(2 / 3, 1 - gift('cold') - less.reduce((a, v) => a + v, 0));

const fresh = (make = {}) => {
  const laid = LAID[make.laid] ? make.laid : 'sword', ids = Object.keys(SKILLS), m = make.majors;
  /* `wake`: where this one comes to. 'crypt' is on the slab inside it, with what was laid on them and nothing else: the
     loaves and the coins are in the crypt's chest (world/crypt.js). 'past' skipped the glass and the crypt both, and
     stands on the hill with what the chest holds. With neither, on the hill as the slice began (docs/story/the-crypt.md) */
  const under = make.wake === 'crypt', past = make.wake === 'past';
  const maj = Array.isArray(m) && m.length === 5 && new Set(m).size === 5 && m.every((k) => SKILLS[k]) ? [...m] : [...MAJORS], min = ids.filter((k) => !maj.includes(k));
  return {
    c: {
      name: 'Wanderer', level: 1, marks: 0, bonus: { hp: 0, stam: 0, mp: 0 },
      /* a level is points placed in five attributes (game/attrs.js; Session 3457): what has been placed, and how many are
         owed and not yet placed. `bonus` is what was given some other way (a sigil's choice, a jump-in's setup) */
      attrs: blank(), points: 0,
      majors: maj, minors: min, laid,
      /* what you told the voice you wanted, on the glass (game/opening.js; docs/story/the-opening.md): one of WANTS' ids,
         or '' for one who was never asked. Kept so that he can say it back; nothing reads it yet */
      want: typeof make.want === 'string' ? make.want : '',
      /* how the body looks under what it wears (LOOKS, above): a row's key to the id chosen in it */
      look: lookOf(make.look),
      skills: Object.fromEntries(ids.map((k) => [k, [maj.includes(k) ? START.major : START.minor, 0]])),
      gold: under ? 0 : 12, laidBy: null /* the shield a torch took the place of */, shed: null /* what was taken off all at once, by its slot (strip) */, inv: [...LAID[laid].inv.map((q) => [...q]), ['travel_clothes', 1], ...(under ? [] : [['bread', 2]]), ...(past ? [['leather_cap', 1]] : [])], equip: { weapon: LAID[laid].weapon, shield: null, body: 'travel_clothes', head: null, hands: null, legs: null, charm: null, cloak: null /* (a new character has none: the first is found; Session 3640) */ },
      been: ['vale'],   /* the regions you have set foot in, whose maps the book holds (`setFoot`; Session 3492) */
      stranger: {} /* who comes after a great gate's seal, and what you answered him there, by the gate's school (game/gatetalk.js; Session 3932) */,
      spell: null, hp: 100, flasks: 3, brew: [], brewed: [], brewPaid: [], brewFresh: [] /* (the last two: what this fill of the flask has been paid for, and what the next rest need not charge; Session 3467) */ /* the effects chosen for the flask, and those its drinks hold now (game/brew.js; Sessions 3458 and 3461) */, journal: [], seen: { people: {}, places: {}, hail: {} /* the regions whose guards have met you; game/welcome.js */ } /* when each person was first met and each place first found (game/journal.js; Session 3594) */, quests: {}, met: {}, sit: {} /* what the four by the old stones have said and been given (game/sitters.js; Session 3830) */, kills: 0, deaths: 0, read: {}, warm: {},
      /* who walks beside you: a companion's id (actors/ally.js, `WHO`), or null for alone. The character's, as who you
         travel with is yours and not the place's. Nothing in the game sets it yet but a jump-in (backlog 4.8) */
      beside: null,
      /* the rest points you have found, by their ids (game/rest.js, `POINTS`): a wayshrine you have lit, an inn you have
         slept at, a fire you have sat by. Travel is between the wayshrines and inns among them. And what the last rest
         left you: `{ k: 'bed' | 'seat', until }`, `until` in hours of the world's clock (RESTED, below; Session 3459) */
      found: {}, rested: null, fed: null /* the last supper you sat down to on your ship, { n, until, day } (`setFed`; Session 3954) */, warmed: null /* the last hot bath you warmed through in, { until } (`setWarmed`; Session 4089) */,
      /* the moves you have earned, each a school and an action ('uisce:sprint'), and which answers each action (game/earned.js, `earnMove`, `setMove`; Session 3809) */
      moves: [], moveOn: {}, casts: {} /* what each great gate gave to cast, by its school, and how: 'mend' or 'take' (game/gatecast.js; Session 3912) */, waits: {} /* and the seconds until each may be cast again, by the spell (Session 3933) */,
      /* the place you asked the way to, until you come to it: { town, place } (world/ways.js), or null (game/askway.js; Session 3787) */
      asked: null,
      picked: {} /* the answers you have picked before, by whose talk it was: { '<talk>': { '<short number>': 1 } } (`setPicked`, below; game/quests.js, `Talk`; Session 4165) */,
      lockKnown: 0,   /* (`knowLock`, below; Session 3857) */
      fought: {},   /* the kinds you have fought, which the loading page's lines wait for (`meet`, below; ui/loading.js; Session 3961) */
      /* the horse you own, by its key in `HORSES` (game/horses.js; Session 3578), or null: yours for good. Where it stands is the world's (`horse`, below) */
      horse: null,
      /* poison in the blood: the seconds of it left (Session 3449; `poison`, `cure`, below). The character's */
      poison: 0,
      /* how cold you are, 0 to 100, and the health the cold holds away until you are warm (`chillTo`, below; game/coldland.js; Session 3988) */
      cold: 0, coldHeld: 0,
    },
    /* `seed`: the world's own number, given as it begins (game/play.js, `startNew`) and never changed: what differs from
       one telling to the next is rolled from it and a place's id (game/mimics.js; Session 3435). 0 for a world from before it */
    w: { meal: null /* what the cook is asked to make for supper (`setMeal`; Session 4105) */, seed: Number.isFinite(make.seed) ? make.seed >>> 0 : 0, day: 1, hour: 8.6, corrupt: 0, flags: {}, taken: {}, dead: {}, zone: under ? 'crypt' : 'vale', x: null, z: null, y: null /* the height you stood at (Session 3497); null in a save from before it, which loads as it always did */, yaw: 0, restAt: 'crypt', sigil: null, gates: {} /* what was done at each great gate's seal, 'mend' or 'take', by its school (`setGate`, game/sealgates.js; Session 3932) */, drops: [], rents: {}, stores: {} /* a rented room's rent and its chest, each by the room's id (game/lodging.js; Session 3599) */, horse: null /* where your horse stands: { zone, x, y, z, yaw } (`standHorse`; Session 3578) */, wick: null /* what you told Hearthwick's stablemaster: { said, day, hour, north } (`tellWat`, game/wick.js; Session 3901) */,
      trade: {} /* what each buyer has had of the goods it wants: { '<place>:<thing>': [day, how many] } (`soldWare`, game/wares.js; Session 3937) */,
      waits: null /* where the one who walks with you was told to wait, or null while they walk: { who, zone, x, y, z, yaw } (`setWait`; Session 3769) */,
      challenge: Number.isInteger(make.challenge) && make.challenge >= 0 && make.challenge < 5 ? make.challenge : 2 /* how hard blows land, 0 to 4 (game/challenge.js, `setChallenge`; Session 3598) */, wrote: 0 /* when this row was last written, by the player's own clock: which save is the newest (game/save.js) */ },
  };
};
export const S = fresh();
// `make` is what the sheet chose: { laid, majors }. With none, the slice's character
export function newGame(make) { const f = fresh(make); S.c = f.c; S.w = f.w; }
export const flag = (k) => S.w.flags[k];
/* who walks beside you is changed by name too: an id of actors/ally.js, or nothing for alone */
export function setBeside(id) { const next = id || null; if (S.c.beside === next) return false; S.c.beside = next; if (S.w.waits && S.w.waits.who !== next) S.w.waits = null; G.emit('beside', next); return true; }
/* and told to wait at a place, { zone, x, y, z, yaw }, or with nothing to come (Session 3769). Who it is is yours; where they stand is the world's */
export function setWait(at) {
  const f = (v) => Math.round(v * 100) / 100, next = at && S.c.beside ? { who: S.c.beside, zone: at.zone, x: f(at.x), y: f(at.y), z: f(at.z), yaw: f(at.yaw || 0) } : null;
  if (!next && !S.w.waits) return false; S.w.waits = next; G.emit('waits', next); return true;
}
/* a horse bought: paid for and yours for good, one to a character (Session 3578). False with too little gold, or with one already */
export function ownHorse(key, cost = 0) { if (S.c.horse || !key || !pay(cost)) return false; S.c.horse = key; G.emit('horse', key); return true; }
/* and where it stands, which is the world's: a place in a region's outdoors, at the height of its feet */
export function standHorse(at) { const f = (v) => Math.round(v * 100) / 100; S.w.horse = { zone: at.zone, x: f(at.x), y: f(at.y), z: f(at.z), yaw: f(at.yaw || 0) }; }
/* a rest point found: yours from then on (Session 3459). True the first time */
export function foundRest(id) { const f = S.c.found || (S.c.found = {}); if (f[id]) return false; f[id] = true; G.emit('found', id); return true; }
/* What a rest leaves you, for a while: skills grow faster by `gain`, for `hours`. A bed is the proper rest; a seat by a
   shrine or a fire is the lesser. First guesses, both rows (his word of 23 Dec 2026: "Beds should give better temporary
   bonuses if used, as it's more of a proper rest"). `until` is in hours of the world's own clock */
export const RESTED = { bed: { name: 'Well rested', gain: 0.10, hours: 24 }, seat: { name: 'Rested', gain: 0.04, hours: 12 }, home: { name: 'Rested at home', gain: 0.15, hours: 36 } /* the bed of a room you rent: a little better than one bought for the night (Session 3599) */ };
export const clockHours = () => (S.w.day || 1) * 24 + (S.w.hour || 0);
export const rested = () => { const r = S.c.rested; return r && RESTED[r.k] && r.until > clockHours() ? r : null; };
/* a rest of kind `k` taken now: a bed's always takes the place of what was there; a seat's never cuts a bed's short */
export function setRested(k) {
  const R = RESTED[k], was = rested(); if (!R) return false;
  if (was && RESTED[was.k].gain > R.gain && was.until > clockHours() + (k === 'seat' ? 0 : R.hours)) return false;   /* (a lesser rest never cuts a better one short; Session 3599) */
  S.c.rested = { k, until: clockHours() + R.hours }; G.emit('rested', k); return true;
}
/* Well fed (Session 3954; Michael, 28 Dec 2026: "Sitting for supper should give you some sort of bonus"): a supper aboard with your crew. More stamina, and it comes back faster, by a tenth with
   one of them at the table and a little more for each of the others, until supper time tomorrow. A bed is for skills, the flask for moments, Orla's soup for cold water: this is for legs. Sleep does
   not end it, or whoever went to bed after supper would have had nothing. First guesses */
export const FED = { hours: 24, one: 0.10, more: 0.03 }, fedK = (n) => (n > 0 ? FED.one + FED.more * (n - 1) : 0);
/* and which it is, by what the cook made (Session 4105; Michael, 29 Dec 2026: "One meal for stamina, one for health, one for magicka. It changes your next day"). `most` and `back`: how many times `fedK` the bar
   grows by, and comes back faster by. Magicka's bar is a third of the others', so it takes twice the share to be felt: one spell more. A supper with no meal's name (an older save's, or bread and cheese with
   no cook aboard) is stamina's, as every supper was */
export const MEALS = { stew: { of: 'hp', most: 1, back: 0 }, fish: { of: 'stam', most: 1, back: 1 }, soup: { of: 'mp', most: 2, back: 1 } };
export const mealOf = (r) => (r && MEALS[r.meal]) || MEALS.fish, fedShare = (n, meal) => Math.round(fedK(n) * mealOf({ meal }).most * 100);
/* what you have asked the cook for: kept until you ask for something else; null, and he chooses (game/meals.js) */
export function setMeal(id) { if (id && !MEALS[id]) return false; S.w.meal = id || null; G.emit('meal', S.w.meal); return true; }
export const fed = () => { const r = S.c.fed; return r && r.until > clockHours() ? r : null; };
/* eaten, with `n` of the crew: once a day, and it mends you whole. False when today's has been had */
export function setFed(n, meal = null) {
  if (!(n > 0) || (S.c.fed && S.c.fed.day === S.w.day)) return false; const p = G.player;
  S.c.fed = { n, until: clockHours() + FED.hours, day: S.w.day, ...(MEALS[meal] ? { meal } : {}) }; recalc(); if (p && !p.dead) { p.hp = p.hpMax; p.stam = p.stamMax; if (meal === 'soup') p.mp = p.mpMax; } G.emit('fed', n); return true;
}
/* Warmed through (Session 4089; Michael, 29 Dec 2026: "Waiting in the hot bath for 10-20 seconds should give you like a 20% resistance to cold for the day or something"): fifteen seconds in the Mark's hot bath,
   and for a day of the game's clock the cold of the land and the air comes on a fifth slower (game/coldland.js, `go`). Another bath begins the day again and adds nothing. The sea kills as fast as ever */
export const WARMED = { secs: 15, hours: 24, less: 0.2 };
export const warmed = () => { const r = S.c.warmed; return r && r.until > clockHours() ? r : null; };
/* true when you were not so already */
export function setWarmed() { const was = warmed(); S.c.warmed = { until: clockHours() + WARMED.hours }; if (!was) G.emit('warmed'); return !was; }
/* Poison (Session 3449; Michael, 23 Dec 2026, of the giant spider: "a powerful bite attack that applies poison damage as
   well"). The smallest honest one: a count of seconds on the character, during which health runs out at `VENOM.rate` a
   second (game/venom.js does the running), shown on the health bar (ui/hud.js). A new dose does not add to an old
   one: the longer of the two is what is left, and never more than `most`. It does not kill: it stops at `floor`,
   and what finishes you is the next blow. Nothing cures it yet but time, a rest, and dying. First guesses */
export const VENOM = { rate: 2, floor: 1, most: 20 };
export function poison(secs) { const was = S.c.poison || 0, v = Math.min(VENOM.most, Math.max(was, secs)); if (v === was) return false; S.c.poison = v; if (was <= 0) G.emit('poisoned', v); return true; }
/* the seconds of it run off as they pass (the one tick that changes it, by name) */
export function wane(dt) { const was = S.c.poison || 0; if (was <= 0) return; S.c.poison = Math.max(0, was - dt); if (S.c.poison <= 0) G.emit('cured'); }
export function cure() { if (!(S.c.poison > 0)) return false; S.c.poison = 0; G.emit('cured'); return true; }
/* a region you have set foot in: its map is in your book from then on (ui/panels.js, the map; Session 3492) */
export function meet(k) { const f = S.c.fought || (S.c.fought = {}); if (f[k]) return false; f[k] = true; return true; }
export function setFoot(id) { const b = S.c.been || (S.c.been = ['vale']); if (!id || b.includes(id)) return false; b.push(id); return true; }
/* a place out at sea drawn on the chart (1), or named on it too (2), and where it lay then (ui/seachart-ink.js; Session 3858) */
/* what a place has had of a thing it wants, and since which day (game/wares.js; Session 3937) */
export function soldWare(key, day, n) { (S.w.trade || (S.w.trade = {}))[key] = [day, n]; }
export function chartMark(id, k, x, z) { (S.w.chart || (S.w.chart = {}))[id] = [k, Math.round(x), Math.round(z)]; G.emit('chart', id, k); }
/* an answer picked in a talk, so that it stands plain among those not picked yet (game/quests.js, `Talk`; Session 4165) */
export function setPicked(talk, k) { const p = S.c.picked || (S.c.picked = {}); (p[talk] || (p[talk] = {}))[k] = 1; }
export function setFlag(k, v = true) { if (S.w.flags[k] !== v) { S.w.flags[k] = v; G.emit('flag', k, v); } }
/* one of the three powers, learnt: 'swift', 'leap' or 'glide' (kept on the character as `S.c.<power>`; Session 3421, the
   old road's milestone, the first stone that teaches) */
export function learn(k) { if (k !== 'swift' && k !== 'leap' && k !== 'glide' || S.c[k]) return false; S.c[k] = true; recalc(); G.emit('learnt', k); G.emit('save'); return true; }
/* how well you know that the lock can be moved: at a count the small sign for it is shown no more (actors/lockon.js; Session 3857) */
export function knowLock(n) { S.c.lockKnown = Math.min(99, (S.c.lockKnown || 0) + n); }
/* the rooms behind doors you have been in, for their signs on the town's map (ui/townmap.js; Session 3975) */
export function wentIn(id) { const r = S.c.rooms || (S.c.rooms = []); if (!r.includes(id)) r.push(id); }
export const skill = (k) => S.c.skills[k][0];
export const perk = (k, at) => S.c.skills[k][0] >= at;
// the skill the hand is using: the weapon's, or Hand-to-hand with none
export const weaponSkill = () => { const w = ITEMS[S.c.equip.weapon]; return w ? w.skill || 'blade' : 'hand'; };
export const counts = (k) => S.c.majors.includes(k) || S.c.minors.includes(k);
export const levelDue = () => S.c.marks >= levelCost(S.c.level);

// ---- carrying and wearing
export const count = (id) => { const e = S.c.inv.find((q) => q[0] === id); return e ? e[1] : 0; };
export function give(id, n = 1, quiet) {
  /* a sheaf is untied as it is taken up, and any that was carried tied from before with it: nothing in a pack could open one (Session 3822) */
  const un = ITEMS[id].opens; if (un) { id = un[0]; n *= un[1]; } if (id === 'arrow') for (const [k, h] of S.c.inv.filter((q) => q[0] !== 'arrow' && ITEMS[q[0]] && (ITEMS[q[0]].opens || [])[0] === 'arrow')) { n += h * ITEMS[k].opens[1]; S.c.inv.splice(S.c.inv.findIndex((q) => q[0] === k), 1); }
  const e = S.c.inv.find((q) => q[0] === id); if (e) e[1] += n; else S.c.inv.push([id, n]);
  if (!quiet) { G.emit('note', (n > 1 ? n + ' × ' : '') + ITEMS[id].name, 'gain is-r' + rarity(id)); say('pickup'); }
  G.emit('inv');
}
export function take(id, n = 1) {
  const i = S.c.inv.findIndex((q) => q[0] === id); if (i < 0 || S.c.inv[i][1] < n) return false;
  S.c.inv[i][1] -= n; if (S.c.inv[i][1] <= 0) { S.c.inv.splice(i, 1); let worn = false; for (const s in S.c.equip) if (S.c.equip[s] === id) { S.c.equip[s] = null; worn = true; } recalc(worn); }
  G.emit('inv'); return true;
}
/* HOW RARE A THING IS (Michael, 17 Dec 2026: what lies on the ground and the chest that held it should show "type and rarity"; Session 3294;
   and of the treasures, 28 Dec: "some sort of indication in the inventory menu that they're rare"; Session 3909). One ladder of four, and
   everything that shows it asks here: the light on the ground (game/drops.js), the chest it lay in (`chestKind`, game/loot.js), the pack, a shop's
   page, a rented room's chest (ui/panels.js, ui/lodging.js) and the line that tells of a pickup (ui/hud.js):
     0 common   what anyone has: food, herbs, hides, arrows, worn-out arms
     1 fine     good work: iron, hide, wool
     2 rare     the best that can be bought, and what is found and never sold: steel, the Crown's, deerhide, a cloak that holds a charge; and what a dangerous creature leaves that may be met again
     3 prized   there is one: a treasure, a named weapon, what a great enemy leaves; and the two metals nobody sells, mithril and orichalcum (Session 3950)
   A row of ITEMS says its own with `rare`; without one it goes by what it is worth (20, 130), and worth alone never makes a thing prized.
   `light` is its colour as it goes into bloom, `ink` on paper, `pale` on the dark of a note: one hue in three places. In the lists each step has a mark of
   its own shape too, for an eye that does not tell the hues apart (ui/panels.css, .pn-rk) */
export const RARITY = [
  { word: 'Common', light: [0.62, 0.58, 0.5] },
  { word: 'Fine', light: [0.2, 0.85, 0.34], ink: '#2f4419', pale: '#cdebbf' },
  { word: 'Rare', light: [0.22, 0.5, 1.3], ink: '#1d3a78', pale: '#bcd3ff' },
  { word: 'Prized', light: [0.82, 0.26, 1.3], ink: '#64197c', pale: '#e6c2ff' },
];
export const rarity = (id) => { const it = ITEMS[id]; return !it ? 0 : it.rare !== undefined ? it.rare : it.type === 'quest' ? 0 : it.value >= 130 ? 2 : it.value >= 20 ? 1 : 0; };
/* what an errand wants is on no step of the ladder. It has a page of its own in the pack, and on the ground a tall pale light, to be found by */
export const wanted = (id) => { const it = ITEMS[id]; return !!it && it.type === 'quest' && it.rare === undefined; };
/* what lies on the ground is the world's (game/drops.js): a row put down, and a row taken up by its key */
export function drop(d) { S.w.drops.push(d); }
/* part of a row taken up: what is left of it stays lying (two draughts and one empty drink) */
export function lessen(k, n) { const d = S.w.drops.find((q) => q.k === k); if (d) d.n -= n; return d; }
export function lift(k) { const i = S.w.drops.findIndex((q) => q.k === k); return i < 0 ? null : S.w.drops.splice(i, 1)[0]; }
export function earn(n, quiet) { S.c.gold += n; if (!quiet && n > 0) { G.emit('note', n + ' gold', 'gain'); say('coin'); } G.emit('inv'); }
export function pay(n) { if (S.c.gold < n) return false; S.c.gold -= n; say('coin'); G.emit('inv'); return true; }
const SLOT = { weapon: 'weapon', shield: 'shield', torch: 'shield', body: 'body', head: 'head', hands: 'hands', legs: 'legs', charm: 'charm', cloak: 'cloak' };
// the places armour is worn. A save from before there were four has the body's alone, and nothing on the rest
// ---- embers, and what they feed (backlog 1.13; his "All as picked" of 15 Dec 2026)
/* A thing with a `charge` row is warm until the blows it lands have run it down, and then it is cold. `S.c.warm[id]` is
   the blows it has left, kept with the character; a thing with no number there has not been used and is full. Warm, it
   does its `dmg`, and what that is over `charge.cold` is the word's harm (game/combat.js, strike); cold, it does
   `charge.cold` and all of it is its hand's kind. Coming in through the North Door makes it full again, for nothing and
   with nothing said (rekindle; game/play.js), and an ember gives back a third. Each change is one of the named acts
   below. The 60 blows, the third and an ember's worth are first guesses. What leaves one (actors/foes.js): the
   Uncleared one time in three (his "Rarer: one in three" of 15 Dec 2026; two in three before), the Wraiths the same by
   the keeper's reading of it, the Warden three */
const fullOf = (id) => (ITEMS[id] && ITEMS[id].charge ? ITEMS[id].charge.full : 0);
export const blowsLeft = (id) => { const f = fullOf(id), v = S.c.warm ? S.c.warm[id] : undefined; return !f ? 0 : typeof v === 'number' ? Math.min(Math.max(v, 0), f) : f; };
export const warmth = (id) => (fullOf(id) ? blowsLeft(id) / fullOf(id) : 0);
// what a weapon does as it is now, and the part of that which is the word's
export const dmgOf = (id) => { const it = ITEMS[id]; return !it ? FIST : it.charge && blowsLeft(id) <= 0 ? it.charge.cold : it.dmg; };
export const wordPart = (id) => { const it = ITEMS[id]; return it && it.charge && blowsLeft(id) > 0 ? (it.dmg - it.charge.cold) / it.dmg : 0; };
// a blow of it landed
export function cool(id, n = 1) {
  const was = blowsLeft(id); if (was <= 0) return false;
  (S.c.warm || (S.c.warm = {}))[id] = Math.max(0, was - n); recalc();
  if (was - n <= 0) { G.emit('note', ITEMS[id].charge.spent); G.emit('inv'); }
  return true;
}
// it is fed by so many blows, or to the full when no number is given; false if it holds no charge or is full already
export function feed(id, n) {
  const f = fullOf(id), was = blowsLeft(id); if (!f || was >= f) return false;
  (S.c.warm || (S.c.warm = {}))[id] = Math.min(f, was + (n === undefined ? f : n)); recalc(); G.emit('inv'); return true;
}
export function rekindle() { for (const [id] of [...S.c.inv]) feed(id); }
// what an ember would feed: the thing in the hand if it holds a charge, or else the first such thing carried
export const fedBy = () => {
  /* (since cloaks hold a charge too, Session 3640: the hand, then the cloak worn, then the pack; the first of them that is not full, or the first if all are) */
  const all = [S.c.equip.weapon, S.c.equip.cloak, S.c.equip.shield, S.c.equip.charm /* (a shield and a charm may hold one too: Session 3859) */, ...S.c.inv.map((q) => q[0])].filter((id) => fullOf(id));
  return all.find((id) => blowsLeft(id) < fullOf(id)) || all[0] || null;
};
/* What a warm cloak does (Session 3640; his word of 26 Dec 2026, "the possibility of being enchanted"): the cloak that is
   on, if it is warm and its `ward` is the one asked for, or null. Three wards, each small: 'hush' (a crouched step and a
   roll are heard half as far; a charge for every WARD.hush metres crept), 'fall' (a fall hurts WARD.fall of what it
   would; a charge for each fall softened), 'well' (a drink from the flask gives back WARD.well of your magicka; a
   charge a drink). `spendWard` takes the charge, through `cool`. First guesses, all of them */
export const WARD = { hush: 3, quiet: 0.5, fall: 0.5, well: 0.25 };
export const wardOn = (k) => { const id = S.c.equip.cloak, it = ITEMS[id]; return it && it.ward === k && blowsLeft(id) > 0 ? id : null; };
export function spendWard(k, n = 1) { const id = wardOn(k); return id ? cool(id, n) : false; }

export const WORN = ['body', 'head', 'hands', 'legs', 'cloak'];
export const wearing = () => WORN.map((s) => ITEMS[S.c.equip[s]]).filter(Boolean);
/* where a thing goes on you (a torch in the shield's place), and what a body looks like in a set of things (`equip`, as
   S.c.equip is): the look of what is worn laid over `base`, what the right hand holds, and what the left. recalc
   dresses you by it, and the pack's figure shows you by it in a thing you have only chosen (ui/figure.js) */
export const slotOf = (it) => SLOT[it.type] || null;
// the shape a thing has in the hand (actors/rig.js, heldItem), for a page that shows it alone: a weapon's, a shield's, the
// torch's. What is worn has none of its own: it is part of the body it is worn on, and is taken off one for the page
// (pieceOf; rig.js, wornPiece). Anything else has none
export const shapeOf = (it) => !it ? null : it.type === 'weapon' || it.type === 'torch' ? it.mesh || null : it.type === 'shield' ? it.mesh || 'shield' : null;
// a worn thing by itself: its slot, and the look of a body (base) that wears it and nothing else of the kind
export const pieceOf = (it, base) => (it && base && WORN.includes(it.type) ? { slot: it.type, spec: { ...base, ...(it.look || {}) } } : null);
export function dressed(equip, base) {
  const w = ITEMS[equip.weapon], sh = ITEMS[equip.shield], held = handOf(w).two ? null : sh;
  const spec = Object.assign({ ...base }, ...WORN.map((s) => ITEMS[equip[s]]).filter(Boolean).map((it) => it.look || {}));
  /* with nothing on the body it is down to the linen that is under everything (actors/figure-bare.js; Session 4095), and a weapon with no belt to hang from has a plain strap */
  if (!ITEMS[equip.body]) { spec.linen = true; if (w && !handOf(w).two) spec.hung = true; }
  return { spec, weapon: w ? w.mesh : null, off: held ? held.mesh || 'shield' : null };
}
/* a roll costs a tenth more for each heavy piece worn: mail and three of iron, four tenths */
export const HEAVY = 0.1;
export function equip(id) {
  const it = ITEMS[id], slot = SLOT[it.type]; if (!slot || !count(id)) return false;
  /* a torch goes where the shield was: put away again, the shield that it took the place of is taken up (Session 3872: one who had lit the way down fought
     the rest of the act without it, and nothing said so) */
  const was = S.c.equip[slot], back = S.c.laidBy; if (it.type === 'torch') S.c.laidBy = was === id ? null : was; else if (slot === 'shield') S.c.laidBy = null; if (slot === 'body' && was !== id) S.c.shed = null;
  S.c.equip[slot] = was === id && slot !== 'weapon' ? (it.type === 'torch' && back && count(back) ? back : null) : id;
  /* what is worn is heard by what it is made of: iron (`heavy`), cloth (what you woke in), leather and hide (the rest) */
  say(!WORN.includes(it.type) ? 'equip' : it.heavy ? 'equip_iron' : id === 'travel_clothes' || (it.type === 'cloak' && id !== 'hide_cloak') ? 'equip_cloth' : 'equip_leather'); recalc(true); G.emit('inv'); return true;
}
/* EVERYTHING COMES OFF (Michael, 29 Dec 2026: "should have the option to unequip everything"; Session 4095). `lay` empties one slot, the weapon's too, which `equip` never
   does because so much asks it to put a thing in the hand; `strip` empties them all and keeps what was in each in `S.c.shed`, and `reclad` puts back just that, where the
   slot is still empty and the thing still carried. A body item put on by hand forgets what was shed: they have dressed themselves. The linen is of the body and no item */
export const barefoot = () => !ITEMS[S.c.equip.body] && !ITEMS[S.c.equip.legs];
const off = () => { say('equip_cloth'); recalc(true); G.emit('inv'); return true; };
export function lay(slot) { if (!S.c.equip[slot]) return false; S.c.equip[slot] = null; return off(); }
export function strip() {
  const e = S.c.equip, on = Object.keys(e).filter((k) => e[k]); if (!on.length) return false;
  const shed = S.c.shed || (S.c.shed = {}); for (const k of on) { shed[k] = e[k]; e[k] = null; } return off();
}
const toPut = () => Object.entries(S.c.shed || {}).filter(([k, id]) => ITEMS[id] && count(id) && !S.c.equip[k]);
export const canReclad = () => toPut().length > 0;
export function reclad() { const L = toPut(); S.c.shed = null; if (!L.length) return false; for (const [k, id] of L) S.c.equip[k] = id; return off(); }
/* Healing, step one of the brewed flask (docs/design/healing.md, his C of 23 Dec 2026; Session 3447). The flask is the
   only thing that heals at once. It is no row of the pack: the pack's page shows it from this (ui/panels.js), and it
   cannot be sold or dropped because it is not carried as a thing. Its name and its line are plain drafts */
export const FLASK = { id: 'flask', name: 'Flask', type: 'flask', share: 0.5, desc: 'It refills when you rest. Walk over a Healing Draught on the ground and one empty drink is filled at once, even in a fight.' };
/* food mends over this many seconds, and anything that takes health stops what is left (actors/player.js, `mend`) */
export const MEND = { secs: 10 };
/* how many of a thing on the ground you can take: every one, but of a Healing Draught only as many as there are empty drinks
   (none, for one with no flask: it stays lying until there is something to fill) */
export const roomFor = (id) => { const p = G.player; return !(ITEMS[id] && ITEMS[id].refills) ? Infinity : p ? Math.max(0, p.flaskMax - p.flasks) : 0; };
/* the named change: up to n empty drinks of the flask filled, with whatever the flask holds (S.c.brewed). How many were */
export function refill(n = 1) { const p = G.player, k = p ? Math.min(n, p.flaskMax - p.flasks) : 0; if (!(k > 0)) return 0; p.flasks += k; G.emit('refilled', k); return k; }
/* how cold the character is, and what of their health is held away for it: the one place it is changed (game/coldland.js; Session 3988) */
export function chillTo(v, held = S.c.coldHeld || 0) { S.c.cold = Math.min(100, Math.max(0, v)); S.c.coldHeld = Math.max(0, held); }
/* why a thing of the pack cannot be used at this moment, in the words shown beside it, or null. "Near" is a rest's
   own rule (`G.enemyNear`, game/play.js) */
export function cannot(id) {
  const it = ITEMS[id], p = G.player; if (!it || !p) return null;
  if (it.type === 'food' && it.heal) return p.hp >= p.hpMax && !it.warm && !(S.c.cold > 0 && G.cold && G.cold.eases(id)) /* (what is hot, or wine, to one who is cold: game/coldland.js) */ ? 'You are not hurt.' : p.mend ? 'You are still mending from the last meal.' : null;
  return null;
}
export function useItem(id) {
  const it = ITEMS[id], p = G.player; if (!count(id)) return false;
  if (it.type === 'potion' || it.type === 'food') {
    const why = cannot(id); if (why) { G.emit('note', why); say('deny'); return false; }
    /* food begins to mend; nothing here gives health at once */
    if (it.warm) p.warm = it.warm;
    if (it.heal) p.mend = { left: it.heal, rate: it.heal / MEND.secs, at: p.hp };
    if (it.stam) p.stam = Math.min(p.stamMax, p.stam + it.stam);
    if (!it.heal && !it.stam) return false;   /* an ingredient: nothing to drink (Session 3458) */
    take(id, 1); say(it.type === 'potion' ? 'potion' : 'pickup'); if (!it.heal) G.fx?.heal(p); G.emit('used', id); return true;
  }
  if (it.type === 'book') { S.c.read[id] = true; G.emit('read', it); return true; }
  /* an ember feeds what holds a charge; with nothing to feed, or that thing full, it stays in the pack */
  if (it.feeds) { const t = fedBy(); if (!t || !feed(t, Math.round(fullOf(t) * it.feeds))) { say('deny'); return false; } take(id, 1); say('pickup'); return true; }
  return equip(id);
}
export const price = (id, selling) => {
  const v = ITEMS[id].value, k = perk('speech', 75) ? 0.2 : perk('speech', 25) ? 0.1 : 0;
  const g = gift('trade'), buy = Math.ceil(v * (1.25 - k) * (1 - g));   /* (one of the Coast; and nobody is ever paid more for a thing than it costs them) */
  return selling ? Math.max(1, Math.min(buy, Math.floor(v * (perk('speech', 100) ? 1 : 0.45 + k) * (1 + g)))) : buy;
};

/* the look is changed by name, as everything saved is: one row of it, to one of that row's ids */
export const setLook = (key, id) => setLooks({ [key]: id });
/* several rows of it at once: one of a people begins with all their looks (`usualOf`). Nothing of it is done if any is not a row's own */
export function setLooks(o) {
  const next = lookOf({ ...S.c.look, ...o }), ks = Object.keys(o); if (ks.some((k) => next[k] !== o[k]) || (S.c.look && ks.every((k) => S.c.look[k] === o[k]))) return false;
  S.c.look = next; recalc(true); return true;
}

// ---- what the body can do follows from what is worn and what has been practised
export function recalc(look) {
  const p = G.player, c = S.c; if (!p) return;
  const w = ITEMS[c.equip.weapon], sh = ITEMS[c.equip.shield], on = wearing(), ch = ITEMS[c.equip.charm];
  const hp0 = p.hpMax, at = gives(c.attrs);
  p.hpMax = 100 + c.bonus.hp + at.hp + (ch && ch.hp || 0);
  p.stamMax = 100 + c.bonus.stam + at.stam + (ch && ch.stam || 0) + (perk('athletics', 25) ? 15 : 0) + (perk('athletics', 100) ? 30 : 0);
  const eaten = fed(), M = mealOf(eaten), gk = eaten ? fedK(eaten.n) : 0, big = (of) => 1 + (M.of === of ? gk * M.most : 0), ek = 1 + (M.of === 'stam' ? gk * M.back : 0); p.stamMax = Math.round(p.stamMax * big('stam'));
  /* a drink of the flask heals a share of the health you would have with no Vigour: what a drink is worth is the
     flask's own to raise, and Alchemy's, never Vigour's (his word on the card, 23 Dec 2026; Session 3462) */
  p.drinkBase = p.hpMax - at.hp; p.hpMax = Math.round(p.hpMax * big('hp'));
  p.mpAttr = at.regenK * (1 + gift('mp') + (M.of === 'mp' ? gk * M.back : 0));   /* Will brings magicka back a little faster (actors/player.js) */
  p.mpMax = 40 + c.bonus.mp + at.mp + (perk('arcana', 75) ? 20 : 0);
  p.mpMax = Math.round(p.mpMax * big('mp'));
  if (p.hpMax > hp0) p.hp += p.hpMax - hp0; p.hp = Math.min(p.hp, p.hpMax);
  /* the skill raised by use decides most of a blow; the attribute that feeds what is in the hand is the smaller part,
     and this is the one place it is applied (game/attrs.js) */
  p.power = (w ? dmgOf(c.equip.weapon) : FIST) * harmK(skill(weaponSkill())) * attrK(c.attrs, w);
  /* a warm thing in the hand: how much of its harm is the word's, and how warm it is, 0 to 1 (for whoever draws it) */
  p.wordPart = w ? wordPart(c.equip.weapon) : 0; p.warmth = w ? warmth(c.equip.weapon) : 0;
  p.quiet = wardOn('hush') ? WARD.quiet : 1;   /* how far a crouched step of yours is heard, of the whole (actors/foes.js; Session 3640) */
  p.postK = (w && w.post || 1);
  p.hand = handOf(w); p.casts = w && w.casts || {};   /* how a better staff or wand casts (ITEMS) */
  /* a thing that takes both hands leaves the shield slung: it stops nothing, and the hand's own guard stands */
  const held = p.hand.two ? null : sh, shield = held && held.type === 'shield' ? held : null;
  /* the guard is a ward when the hand casts and no shield is up beside it. Every guard is paid for in stamina */
  p.ward = !!p.hand.mage && !shield;
  p.armor = on.reduce((a, it) => a + (it.armor || 0), 0) * armourK(skill('armour')) + (shield ? 0.03 : 0);
  p.blockRate = shield ? shield.block : perk('guard', 100) && !p.hand.two ? 1 : p.hand.guard;
  p.guardCost = (shield ? shield.guard : 1) * (perk('guard', 25) ? 0.75 : 1);
  p.parryBonus = perk('guard', 50) ? 0.06 : 0;
  p.rollCost = 17 * (perk('acrobatics', 100) ? 0.5 : perk('acrobatics', 25) ? 0.75 : 1) * (1 + HEAVY * at.heavyK * on.filter((it) => it.heavy).length);
  p.slip = perk('acrobatics', 50) ? 0.06 : 0;
  p.hideK = hideK(skill('sneak'));   /* how far one crouched is seen, by Sneak */
  p.speedK = perk('athletics', 50) ? 1.07 : 1;
  p.regenK = (perk('athletics', 75) ? 1.2 : 1) * ek;
  p.flaskMax = 3 + (flag('flask4') ? 1 : 0);
  /* the glide is a prototype: no ordinary game sets this, only a jump-in (game/jumps.js) */
  p.canGlide = !!c.glide;
  /* and so is the great jump (LEAP, actors/player.js) */
  p.canLeap = !!c.leap;
  /* and the wind's run (SWIFT) */
  p.canSwift = !!c.swift;
  /* and the schools' powers (game/schools.js): `G.schools` is null in any ordinary game */
  /* (and it is there for one who has earned a move of theirs, for that move alone: game/earned.js; Session 3809) */
  G.schools = (c.schools || (c.moves && c.moves.length)) && G.schoolsOf ? G.schoolsOf : null;
  if (look) {
    /* the body's look first, then what is worn on head, hands and legs over it (dressed, above) */
    p.base = { ...p.plain, ...bodyOf(c.look) };
    const d = dressed(c.equip, p.base);
    p.weapon = d.weapon; p.shield = !!shield; p.off = d.off; p.inLinen = !!d.spec.linen; p.glowBlade = !!(w && w.glow); p.rebuild(d.spec);
  }
}

// ---- practice
// marks toward the level, and the word when they have earned it
export function mark(n = 1) {
  const was = levelDue(); S.c.marks += n;
  if (!was && levelDue()) { G.emit('banner', 'You have grown', 'Rest at a shrine, a bed or a camp fire to take the level.'); say('levelup'); }
}
export function gain(k, amt) {
  const s = S.c.skills[k]; if (!s || s[0] >= 100) return;
  { const r = rested(); s[1] += amt * (S.c.minors.includes(k) ? LEARN.minor : 1) * (r ? 1 + RESTED[r.k].gain : 1); }   /* rested, practice tells sooner (RESTED) */
  while (s[1] >= need(s[0]) && s[0] < 100) {
    s[1] -= need(s[0]); s[0]++;
    G.emit('note', SKILLS[k].name + ' ' + s[0], 'skill'); say('skillup');
    const pk = SKILLS[k].perks.find((q) => q[0] === s[0]); if (pk) G.emit('banner', pk[1], SKILLS[k].name + ' ' + s[0] + ' — ' + pk[2]);
    if (counts(k)) mark();
    recalc();
  }
  G.emit('skills');
}
// a level that has been earned is taken at a rest (game/play.js), and each one owes points to place (game/attrs.js)
export function takeLevel() {
  let n = 0;
  while (levelDue()) { S.c.marks -= levelCost(S.c.level); S.c.level++; S.c.points += PER_LEVEL; n++; }
  if (n) { G.emit('banner', 'Level ' + S.c.level, S.c.points + ' points to place in what you are.'); say('levelup'); G.emit('skills'); }
  return n;
}
/* Points owed are placed: `spend` is how many go into each of the five ({ vig: 1, might: 1 }). All of it or none: more
   than is owed, or nothing at all, changes nothing and answers false. What is placed stays placed (no way to take a
   point back is built). Each bar keeps what it held and gains what its top gained */
export function placePoints(spend) {
  const s = spendOf(spend), n = placed(s), c = S.c; if (!n || n > (c.points | 0)) return false;
  const p = G.player, was = p ? [p.stamMax, p.mpMax] : null;
  for (const k of ORDER) c.attrs[k] = (c.attrs[k] | 0) + s[k];
  c.points -= n; recalc();
  if (p) { p.stam = Math.min(p.stamMax, p.stam + Math.max(0, p.stamMax - was[0])); p.mp = Math.min(p.mpMax, p.mp + Math.max(0, p.mpMax - was[1])); }
  say('heal'); G.emit('skills'); return true;
}
/* what the body would be with these points placed as well, without placing them: the screen's "now, and after"
   (ui/levelup.js). The numbers recalc gives, read off a character changed for the length of this call */
export function foresee(spend) {
  const p = G.player, c = S.c, s = spendOf(spend), keep = c.attrs, hp = p.hp, read = () => ({ hp: p.hpMax, stam: p.stamMax, mp: p.mpMax, power: p.power, roll: p.rollCost, regen: p.mpBack() });
  const now = read(); c.attrs = { ...keep }; for (const k of ORDER) c.attrs[k] = (keep[k] | 0) + s[k];
  recalc(); const then = read(); c.attrs = keep; recalc(); p.hp = hp;
  return { now, then };
}

// ---- the journal: dated, in the hand of whoever is keeping it
export function note(text, quest) { S.c.journal.push({ day: S.w.day, hour: S.w.hour, text, quest: quest || null }); G.emit('journal'); }
/* a first meeting or a first finding, dated: `kind` is 'people' or 'places' (game/journal.js; Session 3594) */
export function seen(kind, id, hours) { S.c.seen[kind][id] = Math.round(hours * 100) / 100; G.emit('journal'); }
export { dayName, dateLine } from './calendar.js';   /* the date in words (Session 3594) */
